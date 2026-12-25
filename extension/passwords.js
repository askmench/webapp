// Mench for Chrome: the page of all passwords. What Mench is, in full: https://mench.com/about
//
//   on the left    all of them, the ones with a sign-in code, what wants fixing (weak, used twice, leaked), the sites never saved for, how it opens
//   in the middle  the list; on the right the one that is open: copied, shown, changed, removed, with its code and the passwords it had before
//   Bring in reads another password app's file here, in this page, and Take out writes one for whoever leaves.
// Everything is read from the vault this browser has open (vault.js). What shows a password itself asks for the passkey again two minutes after.
import { esc, strongPassword, server } from './shared.js';
import { siteOf, siteFor } from './site.js';
import { unwrap, wrap, newCode, readCode, printOf } from './seal.js';
import { askPasskey, makePasskey, lockName } from './ways.js';
import { readOtp, codeOf, weak, reused, leaked } from './code.js';
import { table, columns, credentialsOf, written, FIELDS } from './bring.js';
import * as vault from './vault.js';
import { Tx, Hx, ready } from './words.js';

const $ = id => document.getElementById(id), I = {
  all: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2.5 2.5"/>', codes: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', fix: '<path d="M12 3 2.5 20h19zM12 10v4M12 17v.2"/>', never: '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
  ways: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>', eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/>', in: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', out: '<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>' };
const icon = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
const asked = new URLSearchParams(location.search).get('panel');
let v = null, all = [], never = [], tab = 'all', id = '', words = '', panel = '', shown = false, leaks = new Map(), ticking = 0;

function toast(text) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
const day = at => new Date(at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
const tile = e => { const s = siteFor(e); return '<span class="tile">' + (s ? '<img src="' + esc(chrome.runtime.getURL('/_favicon/') + '?pageUrl=' + encodeURIComponent('https://' + s.host) + '&size=64') + '" alt="">' : esc((e.title || '?').slice(0, 1).toUpperCase())) + '</span>'; };

// ---- what is wrong with one ----
let twice = new Set();
const faults = e => [leaks.get(e.id) ? 'leaked' : '', twice.has(e.id) ? 'twice' : '', weak(e.password) ? 'weak' : ''].filter(Boolean);
const FAULT = { leaked: () => Hx('SayLeaked', "Leaked"), twice: () => Hx('SayUsedTwice', "Used twice"), weak: () => Hx('SayWeak', "Weak") };
const FAULT_SAYS = { leaked: e => Hx('SayThisPasswordIsInListsStolenFromOtherSitesSee4ul5', "This password is in lists stolen from other {sites}, seen {} times. Whoever tries passwords tries it early.", leaks.get(e.id).toLocaleString()),
  twice: e => Hx('SayYouUseTheSameOneForWhoeverLearnsItAtOneSigns0j13', "You use the same one for {}. Whoever learns it at one signs in at the others.", esc(all.filter(o => o.id !== e.id && o.password === e.password).slice(0, 4).map(o => o.title).join(', '))), weak: () => Hx('SayAProgramThatGuessesFindsItQuickly55ty', "A program that guesses finds it quickly.") };

// ---- the three columns ----
const TABS = [['all', () => Hx('SayAllPasswords', "All passwords"), () => all], ['codes', () => Hx('SaySignInCodes4e3z', "Sign-in codes"), () => all.filter(e => e.otp)], ['fix', () => Hx('SayToFix', "To fix"), () => all.filter(e => faults(e).length)]];
function drawSide() {
  const b = (k, name, n, bad) => '<button data-tab="' + k + '" class="' + (tab === k ? 'on' : '') + (bad ? ' bad' : '') + '">' + icon(k) + '<span>' + name + '</span>' + (n === '' ? '' : '<b>' + n.toLocaleString() + '</b>') + '</button>';
  $('side').innerHTML = TABS.map(([k, name, list]) => b(k, name(), list().length, k === 'fix' && list().length > 0)).join('') + '<hr>' + b('never', Hx('SayNeverSaved', "Never saved"), never.length) + b('ways', Hx('SayHowItOpens', "How it opens"), '');
}
const listOf = () => { const w = words.trim().toLowerCase().split(/\s+/).filter(Boolean), from = w.length ? all : (TABS.find(t => t[0] === tab) || TABS[0])[2](); return from.filter(e => w.every(x => (e.title + ' ' + (e.url || '') + ' ' + (e.username || '')).toLowerCase().includes(x))).sort((a, b) => String(a.title).localeCompare(String(b.title), undefined, { sensitivity: 'base', numeric: true })); };
function drawRows() {
  const list = listOf(), head = words.trim() ? Hx('SayFound1vw0', "{} found", list.length) : (TABS.find(t => t[0] === tab) || TABS[0])[1]();
  $('rows').innerHTML = '<h2>' + head + '</h2>' + (tab === 'fix' && !words.trim() ? '<p class="say">' + Hx('SayChangeTheseAtTheirSitesTheLeakedOnesFirst7p3c', "Change these at their {sites}, the leaked ones first.") + ' <button class="quiet2" id="leaks" style="text-decoration:underline">' + Hx('SayLookForLeakedOnes', "Look for leaked ones") + '</button></p>' : '')
    + (list.map(e => '<button class="it' + (e.id === id ? ' on' : '') + '" data-id="' + esc(e.id) + '">' + tile(e) + '<span class="w"><b>' + esc(e.title) + '</b><small>' + esc(e.username || Tx('SayNoUserName', "No user name")) + '</small></span>' + (tab === 'fix' ? '<span class="flagged' + (faults(e)[0] === 'leaked' ? '' : ' soft') + '">' + (FAULT[faults(e)[0]] || (() => ''))() + '</span>' : '') + '</button>').join('')
      || '<p class="say">' + (words.trim() ? Hx('SayNothingFitsThatSearch10su', "Nothing fits that search.") : tab === 'fix' ? Hx('SayNothingToFix8k17', "Nothing to fix.") : tab === 'codes' ? Hx('SayNoneHasASignInCodeYetOpenOnePressEditAndPast17w9', "None has a sign-in code yet. Open one, press {[Edit]}, and paste the key its {site} gives you.") : Hx('SayYourVaultIsEmpty92rf', "Your {vault} is empty.")) + '</p>');
}
const field = (name, value, { mono, copy, dots, note, more = '' } = {}) => '<div class="f"><span class="k">' + name + '</span><span class="v' + (mono ? ' mono' : '') + (dots ? ' dots' : '') + (note ? ' note' : '') + '">' + value + '</span>' + more + (copy ? '<button class="round" data-copy="' + copy + '" title="' + Hx('SayCopy', "Copy") + '" aria-label="' + Hx('SayCopy', "Copy") + '">' + icon('copy') + '</button>' : '') + '</div>';
function drawOne() {
  clearInterval(ticking); const m = $('one');
  if (panel) return PANELS[panel](m);
  if (tab === 'never') return neverView(m); if (tab === 'ways') return waysView(m);
  const e = all.find(x => x.id === id);
  if (!e) { m.innerHTML = '<div class="none"><b>' + (all.length ? Hx('SayChooseOneOnTheLeft', "Choose one on the left") : Hx('SayNothingHereYet', "Nothing here yet")) + '</b><span>' + (all.length ? Hx('SayItsPasswordStaysHiddenUntilYouAskForIt40ys', "Its password stays hidden until you ask for it.") : Hx('SaySignInToASiteAndMenchForChromeAsksToKeepTheP1a7n', "Sign in to {a site} and {Mench for Chrome} asks to keep the password. Or bring in what another {app} has.")) + '</span>' + (all.length ? '' : '<button class="btn" data-panel="bring">' + Hx('SayBringIn', "Bring in") + '</button>') + '</div>'; return; }
  const s = siteFor(e), bad = faults(e);
  m.innerHTML = '<div class="head">' + tile(e) + '<div><h1>' + esc(e.title) + '</h1>' + (s ? '<a href="' + esc(/^https?:/i.test(e.url || '') ? e.url : 'https://' + s.host) + '" target="_blank" rel="noopener noreferrer">' + esc(s.host) + '</a>' : '') + '</div><div class="b"><button class="btn small line" data-panel="edit">' + Hx('SayEdit', "Edit") + '</button><button class="btn small line" id="remove">' + Hx('SayRemove', "Remove") + '</button></div></div>'
    + bad.map(f => '<div class="warn">' + icon('fix') + '<span><b>' + FAULT[f]() + '</b>' + FAULT_SAYS[f](e) + '</span></div>').join('') + (bad.length && s ? '<p class="hint" style="margin:0 0 16px"><a style="text-decoration:underline" href="https://' + esc(s.host) + '/.well-known/change-password" target="_blank" rel="noopener noreferrer">' + Hx('SayChangeItAt1vrg', "Change it at {}", esc(s.host)) + '</a></p>' : '')
    + '<div class="sheetbox">' + (e.username ? field(Hx('SayUserName', "User name"), esc(e.username), { copy: 'username' }) : '')
    + (e.password ? field(Hx('SayPassword', "Password"), shown ? esc(e.password) : '••••••••••', { mono: shown, dots: !shown, copy: 'password', more: '<button class="round" id="show" title="' + (shown ? Hx('SayHide', "Hide") : Hx('SayShow', "Show")) + '" aria-label="' + (shown ? Hx('SayHide', "Hide") : Hx('SayShow', "Show")) + '">' + icon('eye') + '</button>' }) : '')
    + (e.otp ? field(Hx('SaySignInCode94ka', "Sign-in code"), '<span class="otp" id="otp">··· ···</span>', { copy: 'otp', more: '<svg class="ring" id="ring" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12"/><circle cx="15" cy="15" r="12" stroke-dasharray="75.4"/></svg>' }) : '')
    + (e.notes ? field(Hx('SayRemarks', "Remarks"), shown ? esc(e.notes) : '••••••', { note: shown, dots: !shown, more: e.password ? '' : '<button class="round" id="show" aria-label="' + Hx('SayShow', "Show") + '">' + icon('eye') + '</button>' }) : '') + '</div>'
    + ((e.was || []).length ? '<details class="before"><summary>' + Hx('SayPasswordsItHadBefore', "Passwords it had before") + '</summary><ul>' + (shown ? e.was.map(w => '<li><span>' + Hx('SayUntil7s8f', "until {}", esc(day(w.at))) + '</span>' + esc(w.password) + '</li>').join('') : '<li><button class="btn small line" id="show2">' + Hx('SayShow', "Show") + '</button></li>') + '</ul></details>' : '')
    + '<p class="changed">' + Hx('SayKeptAsItIsSince4q35', "Kept as it is since {}", esc(day(e.at))) + '</p>';
  if (e.otp) { const tick = async () => { const c = await codeOf(e.otp).catch(() => null), o = $('otp'), r = $('ring'); if (!o) return clearInterval(ticking); if (!c) { o.textContent = Tx('SayThisKeyGivesNoCode', "This key gives no code"); return; } o.textContent = c.code.replace(/^(\d{3})(\d+)$/, '$1 $2'); r.classList.toggle('late', c.left <= 5); r.lastElementChild.style.strokeDashoffset = 75.4 * (1 - c.left / c.period); }; tick(); ticking = setInterval(tick, 1000); }
}
const draw = () => { drawSide(); drawRows(); drawOne(); };

// ---- asking for the passkey again ----
async function sure() {
  if (await vault.openedLately()) return true;
  if (!v.ways.some(w => w.k === 'passkey')) { await vault.shut(); location.href = 'unlock.html?then=passwords'; return false; }
  try { const g = await askPasskey(v.ways); await vault.open(await unwrap(g.secret, 'passkey', v.owner, g.way.w)); return true; } catch (x) { toast(x.message); return false; }
}
async function copy(text, said) { try { await navigator.clipboard.writeText(text); toast(said); } catch (x) { toast(Tx('SayCouldNotCopy', "Could not copy")); } }

// ---- changing one, or a new one ----
const PANELS = {
  edit: m => editView(m, all.find(e => e.id === id) || {}), add: m => editView(m, {}),
  bring: m => bringView(m), out: m => outView(m)
};
function editView(m, e) {
  const label = (name, k, attrs = '') => '<label>' + name + '<input class="field" name="' + k + '" value="' + esc(e[k] || '') + '" autocomplete="off" spellcheck="false" ' + attrs + '></label>';
  m.innerHTML = '<form class="edit" id="edit"><h1 style="margin:0;font-size:24px">' + (e.id ? Hx('SayEdit', "Edit") : Hx('SayAddAPassword', "Add a password")) + '</h1>' + label(Hx('SaySite', "Site"), 'url', 'placeholder="https://example.com"') + label(Hx('SayName', "Name"), 'title') + label(Hx('SayUserName', "User name"), 'username')
    + '<label>' + Hx('SayPassword', "Password") + '<span class="line2"><input class="field mono" name="password" value="' + esc(e.password || '') + '" autocomplete="off" spellcheck="false" type="' + (e.id ? 'password' : 'text') + '"><button type="button" class="btn line" id="gen">' + icon('dice') + Hx('SayMakeOne', "Make one") + '</button></span></label>'
    + label(Hx('SaySignInCode94ka', "Sign-in code"), 'otp', 'placeholder="' + Hx('SayTheKeyTheSiteShowsBesideItsQRCode7clm', "The key the {site} shows beside its QR code") + '"') + '<label>' + Hx('SayRemarks', "Remarks") + '<textarea class="field" name="notes">' + esc(e.notes || '') + '</textarea></label><p class="err" id="err" role="alert"></p><div class="foot2"><button type="button" class="btn line" id="no">' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SaySave', "Save") + '</button></div></form>';
  const f = $('edit'); f.elements[e.id ? 'username' : 'url'].focus();
  f.elements.password.onfocus = async () => { if (f.elements.password.type === 'password' && await sure()) f.elements.password.type = 'text'; };
  $('gen').onclick = () => { f.elements.password.type = 'text'; f.elements.password.value = strongPassword(); }; $('no').onclick = () => { panel = ''; drawOne(); };
  f.onsubmit = async x => {
    x.preventDefault(); const one = Object.fromEntries(FIELDS.map(k => [k, f.elements[k].value])), s = siteOf(one.url), say = t => { $('err').textContent = t; };
    if (one.url.trim() && !s) return say(Tx('SayWriteTheSiteAsAnAddressSuchAsExampleCom3sl4', "Write the site as an address, such as example.com")); if (one.otp.trim() && !readOtp(one.otp)) return say(Tx('SayThatIsNoKeyForASignInCodeItIs16LettersAndDig8gv1', "That is no key for a sign-in code. It is 16 letters and digits or more, or the text behind the QR code."));
    if (one.url.trim() && !/^https?:/i.test(one.url.trim())) one.url = 'https://' + one.url.trim(); if (!one.title.trim() && s) one.title = s.base;
    try { id = await vault.keep(one, e.id || ''); panel = ''; shown = false; await load(); toast(Tx('SaySaved', "Saved")); } catch (y) { say(y.message); }
  };
}

// ---- bringing in, and taking out ----
function bringView(m) {
  m.innerHTML = '<div class="sec2"><h1>' + Hx('SayBringYourPasswordsIn', "Bring your passwords in") + '</h1><p>' + Hx('SayExportThemFromTheAppYouUseNowAndDropTheFileH7nl4', "Export them from the {app} you use now and drop the file here. It is read in this window alone, and locked before anything is sent.") + '</p></div><label class="drop" id="drop"><b>' + Hx('SayDropTheFileHere', "Drop the file here") + '</b><span class="hint">' + Hx('SayOrChooseItACsvFile13oh', "or choose it: a .csv file") + '</span><input type="file" id="file" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden><span class="btn small line">' + Hx('SayChooseAFile', "Choose a file") + '</span></label>'
    + '<ul class="apps"><li><b>' + Hx('SayApple', "Apple") + '</b> ' + Hx('SayOpenPasswordsThenFileExportAllPasswordsToFil6mpc', "Open Passwords, then File, Export All Passwords to File.") + '</li><li><b>' + Hx('SayChrome', "{Chrome}") + '</b> ' + Hx('SayOpenChromePasswordManagerSettingsThenDownloa5hye', "Open chrome://password-manager/settings, then Download file.") + '</li><li><b>' + Hx('Say1PasswordBitwardenLastPassDashlane4817', "1Password, Bitwarden, LastPass, Dashlane") + '</b> ' + Hx('SayLookForExportAndChooseCSV1hij', "Look for Export, and choose CSV.") + '</li></ul><div id="found"></div>';
  const read = async file => {
    const box = $('found'); if (!file) return; const rows = table(await file.text()), cols = columns(rows), list = credentialsOf(rows, cols);
    if (!list.length) { box.innerHTML = '<p class="err">' + Hx('SayNoCredentialWasFoundInThatItNeedsAColumnForT8cev', "No {credential} was found in that: it needs a column for the name or site, and one for the user name or the password") + '</p>'; return; }
    box.innerHTML = '<div class="sheetbox">' + field(Hx('SayFound', "Found"), '<b>' + list.length.toLocaleString() + '</b>') + field(Hx('SayTheFirstFew', "The first few"), esc(list.slice(0, 5).map(e => e.title || (siteOf(e.url) || {}).host || e.username).join(', '))) + (list.some(e => e.otp) ? field(Hx('SaySignInCodes4e3z', "Sign-in codes"), String(list.filter(e => e.otp).length)) : '') + '</div><p style="margin:16px 0"><button class="btn" id="keep">' + Hx('SayKeepThemInMyVault', "Keep them in my {vault}") + '</button></p>';
    $('keep').onclick = async x => { x.target.disabled = true; try { const r = await vault.keepAll(list, (n, of) => { x.target.textContent = n + ' / ' + of; }); panel = ''; await load(); toast(Tx('SayKeptInYourVault1xh4', "{} kept in your {vault}", r.added.toLocaleString()) + (r.same ? ' · ' + Tx('SayWereThereAlready4jeu', "{} were there already", r.same.toLocaleString()) : '')); $('one').innerHTML = '<div class="none"><b>' + Hx('SayDeleteTheFileNow', "Delete the file now") + '</b><span>' + Hx('SayItHoldsEveryPasswordInTheOpenEmptyTheBinAfte0om0', "It holds every password in the open. Empty the bin after it.") + '</span></div>'; } catch (y) { x.target.disabled = false; toast(y.message); } };
  };
  $('file').onchange = e => read(e.target.files[0]); const d = $('drop');
  d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over'); d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); read(e.dataTransfer.files[0]); };
}
function outView(m) {
  m.innerHTML = '<div class="sec2"><h1>' + Hx('SayTakeYourPasswordsOut', "Take your passwords out") + '</h1><p>' + Hx('SayYouGetAFileThatAnyPasswordAppReadsItHoldsEve049l', "You get a file that any password {app} reads. It holds every password in the open, so delete it once you have used it.") + '</p><button class="btn" id="write">' + Hx('SayWriteTheFile', "Write the file") + '</button></div>';
  $('write').onclick = async () => { if (!(await sure())) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([written(all.filter(e => !e.broken))], { type: 'text/csv' })); a.download = Tx('SayMenchPasswordsCsv2ow7', "{Mench} passwords.csv"); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
}

// ---- the sites never saved for, and how the vault opens ----
function neverView(m) {
  m.innerHTML = '<div class="sec2"><h1>' + Hx('SayNeverSaved', "Never saved") + '</h1><p>' + Hx('SayYouSaidNeverOnTheseSitesTakeOneBackAndYouAre32yu', "You said never on these {sites}. Take one back and you are asked there again.") + '</p></div>' + (never.length ? '<div class="sheetbox">' + never.map(s => '<div class="f"><span class="v">' + esc(s) + '</span><button class="btn small line" data-again="' + esc(s) + '">' + Hx('SayAskAgain', "Ask again") + '</button></div>').join('') + '</div>' : '<p class="hint">' + Hx('SayNoneSoFar8iuq', "None so far.") + '</p>');
}
function waysView(m) {
  const keys = v.ways.filter(w => w.k === 'passkey'), code = v.ways.find(w => w.k === 'code');
  m.innerHTML = '<div class="sec2"><h1>' + Hx('SayHowItOpens', "How it opens") + '</h1><p>' + Hx('SayAnyOneOfTheseOpensYourVaultMenchHasNoneOfThe9ny3', "Any one of these opens your {vault}. {Mench} has none of them.") + '</p></div><div class="sheetbox">' + keys.map(w => '<div class="f"><span class="v"><b>' + esc(w.n || Tx('SayAPasskey', "A passkey")) + '</b><br><small class="dim">' + Hx('SaySince9o0d', "Since {}", esc(day(w.at))) + '</small></span><button class="btn small line" data-dropway="' + esc(w.link) + '">' + Hx('SayTakeBack', "Take back") + '</button></div>').join('')
    + '<div class="f"><span class="v"><b>' + Hx('SayYourRecoveryCode', "Your recovery code") + '</b><br><small class="dim">' + Hx('SaySince9o0d', "Since {}", esc(day(code.at))) + '</small></span><button class="btn small line" id="recode">' + Hx('SayMakeANewOne', "Make a new one") + '</button></div></div><p style="margin:16px 0"><button class="btn line" id="addkey">' + (lockName() ? Hx('SayAddOnThisComputer2hs1', "Add {} on this computer", esc(lockName())) : Hx('SayAddAPasskeyOnThisComputer', "Add a passkey on this computer")) + '</button></p><div id="new"></div>';
}

// ---- what is pressed ----
async function load() { v = await vault.kept({ fresh: true }); const e = await vault.entries(v); if (!e || !v.ways.length) { location.replace('unlock.html?then=passwords' + (PANELS[asked] ? '&panel=' + asked : '')); return false; } all = e; twice = reused(all, x => (siteFor(x) || {}).base); never = await vault.never(); draw(); return true; }
document.addEventListener('click', async ev => {
  const at = sel => ev.target.closest(sel), t = at('[data-tab]'), it = at('[data-id]'), p = at('[data-panel]'), c = at('[data-copy]'), e = all.find(x => x.id === id);
  if (t) { tab = t.dataset.tab; panel = ''; words = $('q').value = ''; shown = false; if (tab !== 'all' && !listOf().some(x => x.id === id)) id = ''; return draw(); }
  if (it) { id = it.dataset.id; panel = ''; shown = false; if (tab === 'never' || tab === 'ways') tab = 'all'; return draw(); }
  if (p) { panel = p.dataset.panel; if (panel === 'add') id = ''; shown = false; return draw(); }
  if (at('#lock')) { await vault.shut(); chrome.runtime.sendMessage({ type: 'shut' }).catch(() => {}); location.replace('unlock.html?then=passwords&wait=1'); return; }
  if (at('#home')) { ev.preventDefault(); chrome.tabs.create({ url: await server() }); return; }
  if (at('#show') || at('#show2')) { if (!shown && !(await sure())) return; const open = !!at('#show2'); shown = !shown; drawOne(); if (open) document.querySelector('.before').open = true; if (shown) { const was = id; setTimeout(() => { if (shown && id === was && !panel) { shown = false; drawOne(); } }, 30000); } return; }
  if (c && e) { const k = c.dataset.copy; if (k === 'username') return copy(e.username, Tx('SayUserNameCopied', "User name copied")); if (!(await sure())) return; if (k === 'otp') { const o = await codeOf(e.otp); return o && copy(o.code, Tx('SayCodeCopied', "Code copied")); } return copy(e.password, Tx('SayPasswordCopied', "Password copied")); }
  if (at('#remove') && e) { if (confirm(Tx('SayRemoveFromYourVault18sc', "Remove {} from your {vault}?", e.title) + '\n' + Tx('SayItCannotBeBroughtBackFromHere85p8', "It cannot be brought back from here."))) { try { await vault.drop(e.id); id = ''; await load(); toast(Tx('SayRemovedFromYourVault', "Removed from your {vault}")); } catch (x) { toast(x.message); } } return; }
  if (at('[data-again]')) { never = await vault.setNever(never.filter(s => s !== at('[data-again]').dataset.again)); return draw(); }
  if (at('[data-dropway]')) { if (!confirm(Tx('SayTakeThisWayBackAComputerThatOpenedYourVaultW5jii', "Take this way back? A computer that opened your {vault} with it needs your recovery code from then on."))) return; try { v = await vault.dropWay(at('[data-dropway]').dataset.dropway); draw(); } catch (x) { toast(x.message); } return; }
  if (at('#addkey')) { const b = at('#addkey'); b.disabled = true; try { const raw = await vault.key(), { secret, had, ...way } = await makePasskey({ base: await server(), owner: v.owner, handle: ((await chrome.storage.local.get('member')).member || {}).handle, ways: v.ways }); if (had) toast(Tx('SayThisComputerHasOneAlready4kq0', "This computer has one already.")); else v = await vault.addWays([{ ...way, n: [lockName() || Tx('SayPasskey', "Passkey"), String((navigator.userAgentData || {}).platform || '').replace('macOS', 'Mac')].filter(Boolean).join(' · '), f: await printOf(raw), w: await wrap(secret, 'passkey', v.owner, raw) }]); draw(); } catch (x) { b.disabled = false; toast(x.message); } return; }
  if (at('#recode')) { if (!(await sure())) return; const raw = await vault.key(), code = await newCode(); $('new').innerHTML = '<div class="sheetbox">' + field(Hx('SayYourNewCode', "Your new code"), esc(code), { mono: true }) + '</div><p class="hint" style="margin:12px 0">' + Hx('SayWriteItDownOrPrintItTheOneBeforeStopsWorking29kv', "Write it down or print it. The one before stops working when you press Use it.") + '</p><button class="btn" id="usecode">' + Hx('SayUseIt', "Use it") + '</button>';
    $('usecode').onclick = async () => { try { v = await vault.addWays([{ k: 'code', f: await printOf(raw), w: await wrap((await readCode(code)).secret, 'code', v.owner, raw) }]); draw(); toast(Tx('SayYourNewRecoveryCodeIsInUse', "Your new recovery code is in use")); } catch (x) { toast(x.message); } }; return; }
  if (at('#leaks')) { const b = at('#leaks'), list = [...new Set(all.map(x => x.password).filter(Boolean))]; b.disabled = true; let n = 0, bad = 0; const found = new Map();
    await Promise.all(Array.from({ length: 6 }, async () => { while (list.length) { const w = list.pop(); try { found.set(w, await leaked(w)); } catch (x) { bad++; } b.textContent = ++n + ''; } })); leaks = new Map(all.filter(x => found.get(x.password)).map(x => [x.id, found.get(x.password)])); draw(); toast(bad ? Tx('SayCouldNotBeLookedUp97l2', "{} could not be looked up", bad) : leaks.size ? Tx('SayLeaked5bxg', "{} leaked", leaks.size) : Tx('SayNoneOfThemIsOnAList', "None of them is on a list")); }
});
$('q').oninput = e => { words = e.target.value; drawRows(); };
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('q').focus(); } });
chrome.runtime.onMessage.addListener(m => { if (m && m.type === 'shut') location.replace('unlock.html?then=passwords&wait=1'); });
(async () => {
  await ready(); document.title = Tx('SayPasswords', "Passwords"); $('home').querySelector('span').textContent = Tx('SayMench', "{Mench}"); $('q').placeholder = Tx('SaySearch', "Search"); $('q').setAttribute('aria-label', Tx('SaySearch', "Search"));
  $('tops').innerHTML = '<button class="btn small line" data-panel="bring">' + icon('in') + Hx('SayBringIn', "Bring in") + '</button><button class="btn small line" data-panel="out">' + icon('out') + Hx('SayTakeOut', "Take out") + '</button><button class="btn small line" id="lock">' + icon('ways') + Hx('SayLock', "Lock") + '</button><button class="btn small" data-panel="add">' + icon('plus') + Hx('SayAdd', "Add") + '</button>';
  if (await load() && PANELS[asked]) { panel = asked; draw(); }
})();
