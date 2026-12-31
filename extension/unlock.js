// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the window a vault is locked and opened in. What Mench is, in full: https://mench.com/about
//
//   a vault with no lock yet   its key is made here, then a passkey that opens it, then the recovery code, which is printed and typed back. Only
//                              then is anything sent to Mench, and what was kept there before is locked anew.
//   a vault with one           the passkey is asked for at once; the recovery code, or a password of this computer's own, are the other ways in.
//                              ?copy=<id> puts one password on the clipboard once it is open (&what=code its sign-in code), ?then=passwords goes on to
//                              the page of all of them, ?wait=1 asks only once it is pressed (it was just locked).
//   ?fill=<word>               one that goes into a page once the passkey was given, for a member who wants to be asked each time
//   ?ask=<id>                  an AI model asks to sign in (asks.js): who, where and why is said here, and the passkey is asked for each time, once it is pressed
import { esc, avatar, leads, server, account } from './shared.js';
import { newKey, printOf, wrap, unwrap, newCode, readCode, stretch, random, b64, unb64, ROUNDS } from './seal.js';
import { askPasskey, makePasskey, lockName } from './ways.js';
import { codeOf } from './code.js';
import { siteOf } from './site.js';
import * as vault from './vault.js';
import { Tx, Hx, Nx, ready } from './words.js';

const $ = id => document.getElementById(id), main = $('main'), asked = new URLSearchParams(location.search), least = () => Nx('CharactersInAComputerPassword', { least: 10 }), rounds = () => Nx('TimesAComputerPasswordIsStretched', { least: ROUNDS });
const tell = msg => chrome.runtime.sendMessage(msg).catch(() => null);
const art = (how = '') => '<div class="art ' + how + '" id="art"><svg viewBox="0 0 64 64" aria-hidden="true"><path class="shackle" d="M20 32V21a12 12 0 0 1 24 0v11"/><rect class="body" x="12" y="29" width="40" height="28" rx="8"/><circle class="hole" cx="32" cy="41" r="2.4"/><path class="hole" d="M32 43v5"/></svg></div>';
const steps = at => '<div class="steps" aria-hidden="true">' + [0, 1, 2].map(i => '<i class="' + (i <= at ? 'on' : '') + '"></i>').join('') + '</div>';
const busy = on => { const a = $('art'); if (a) a.classList.toggle('busy', on); };
function show(html) { main.innerHTML = html + '<p class="err" id="err" role="alert"></p>'; }
const fail = e => { busy(false); const p = $('err'); if (p) p.textContent = (e && e.message) || String(e); };
// a press that takes a while: once at a time, and what went wrong is said under it
const on = (id, work) => { const b = $(id); if (b) b.onclick = async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; $('err').textContent = ''; try { await work(b); } catch (x) { fail(x); } finally { b.disabled = false; } }; };
const touch = () => { const n = lockName(); return n ? Hx('SayUse8a00', "Use {}", esc(n)) : Hx('SayUseAPasskey', "Use a passkey"); };

// ---- a password of this computer's own ----
// For a computer whose passkeys give no secret. What it opens is kept in this browser alone, so nobody can guess at it from anywhere else.
async function keepPassword(password, key, owner) { const s = random(16); const i = rounds(); await chrome.storage.local.set({ pass: { s: b64(s), i, w: await wrap(await stretch(password, s, i), 'password', owner, key), f: await printOf(key) } }); }
async function byPassword(password, pass, owner) { try { return await unwrap(await stretch(password, unb64(pass.s), pass.i), 'password', owner, pass.w); } catch (e) { throw new Error(Tx('SayThatIsNotThePasswordOfThisComputer11ee', "That is not the password of this computer.")); } }
const passwordForm = go => '<form class="form" id="own"><label>' + Hx('SayAPasswordForThisComputer', "A password for this computer") + '<input class="field" type="password" name="a" autocomplete="new-password" required minlength="' + least() + '"></label><label>' + Hx('SayTheSameOnceMore', "The same once more") + '<input class="field" type="password" name="b" autocomplete="new-password" required></label><button class="btn wide">' + go + '</button></form>';
const onPassword = done => { $('own').onsubmit = async e => { e.preventDefault(); const f = e.target, a = f.a.value; if (a.length < least()) return fail(new Error(Tx('SayCharactersOrMore56hu', "{} characters or more.", least()))); if (a !== f.b.value) return fail(new Error(Tx('SayTheTwoAreNotTheSame2mas', "The two are not the same."))); try { await done(a); } catch (x) { fail(x); } }; f0(); };
const inFront = () => document.hasFocus() ? Promise.resolve() : new Promise(done => addEventListener('focus', done, { once: true }));      // (Chrome asks for a passkey only from the window in front)
const f0 = () => { const i = main.querySelector('input, textarea'); if (i) i.focus(); };

// ---- a lock for a vault that has none ----
function begin(v) {
  show(art('open') + steps(0) + '<h1>' + Hx('SayLockYourPasswords', "Lock your passwords") + '</h1><p>' + Hx('SayFromNowOnOnlyYouCanOpenThemNotMenchAndNobody7am7', "From now on only you can open them. Not {Mench}, and nobody who gets into its server.") + '</p>'
    + '<button class="btn wide" id="go">' + touch() + '</button><button class="quiet" id="mine">' + Hx('SayUseAPasswordOfMyOwnInstead', "Use a password of my own instead") + '</button>');
  on('go', async () => { busy(true); const key = newKey(), made = await makePasskey({ base: await server(), owner: v.owner, handle: (await account()).member.handle, ways: [] }), { secret, had, ...way } = made;
    busy(false); await codeStep(v, key, { ways: [{ ...way, n: wayName(), w: await wrap(secret, 'passkey', v.owner, key) }] }); });
  on('mine', async () => { show(art('open') + steps(0) + '<h1>' + Hx('SayChooseAPasswordForThisComputer', "Choose a password for this computer") + '</h1><p>' + Hx('SayItOpensYourVaultHereAndIsNeverSentAnywhereOn6gmk', "It opens your {vault} here and is never sent anywhere. On another computer you use your recovery code.") + '</p>' + passwordForm(Hx('SayGoOn', "Go on")));
    onPassword(async password => codeStep(v, newKey(), { ways: [], password })); });
}
const wayName = () => { const os = String((navigator.userAgentData || {}).platform || navigator.platform || '').replace(/^macOS$|^MacIntel$/, 'Mac').slice(0, 30); return [lockName() || Tx('SayPasskey', "Passkey"), os].filter(Boolean).join(' · '); };
const codeBox = code => '<div class="code">' + code.split('-').map(p => '<span>' + esc(p) + '</span>').join('') + '</div>';
async function sheet(code) {
  const old = document.querySelector('.sheet'); if (old) old.remove(); const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = '<h1>' + Hx('SayTheRecoveryCodeOfMyMenchVault8pul', "The recovery code of my {Mench} {vault}") + '</h1><p>' + leads(await server(), ((await account()).member || {}).handle) + ' · ' + esc(new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })) + '</p>' + codeBox(code)
    + '<p>' + Hx('SayItOpensMyPasswordsWhenNoComputerOfMineCanNob1ehy', "It opens my passwords when no computer of mine can. Nobody can make another one for me, {Mench} included.") + '</p><p>' + Hx('SayToUseItOpenMenchForChromePressOpenMyPassword1dxb', "To use it: open {Mench for Chrome}, press {[Open my passwords]}, then {[Use my recovery code]}.") + '</p>';
  document.body.appendChild(s);
}
async function codeStep(v, key, { ways, password = '' }) {
  const code = await newCode(), last = code.slice(-4);
  show(art('open') + steps(1) + '<h1>' + Hx('SayPrintYourRecoveryCode', "Print your recovery code") + '</h1><p>' + Hx('SayIfYouLoseEveryComputerYouHaveThisIsTheOnlyWa7i88', "If you lose every computer you have, this is the only way back in.") + '</p>' + codeBox(code)
    + '<div class="pair"><button class="btn" id="print">' + Hx('SayPrint', "Print") + '</button><button class="btn line" id="copy">' + Hx('SayCopy', "Copy") + '</button></div>'
    + '<form class="form" id="back"><label>' + Hx('SayItsLastFourCharactersToShowYouHaveIt9sbv', "Its last four characters, to show you have it") + '<input class="field mono" name="last" maxlength="5" autocomplete="off" spellcheck="false" required></label><button class="btn wide">' + Hx('SayLockMyPasswords', "Lock my passwords") + '</button></form>');
  await sheet(code);
  on('print', async () => print()); on('copy', async b => { await navigator.clipboard.writeText(code); b.textContent = Tx('SayCopied', "Copied"); });
  $('back').onsubmit = async e => {
    e.preventDefault(); const typed = e.target.last.value.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); if (typed !== last) return fail(new Error(Tx('SayThoseAreNotItsLastFourCharacters953a', "Those are not its last four characters.")));
    const b = e.target.querySelector('button'); if (b.disabled) return; b.disabled = true; $('err').textContent = '';
    try { await lockIt(v, key, { ways, password, code }); } catch (x) { b.disabled = false; fail(x); }
  };
}
async function lockIt(v, key, { ways, password, code }) {
  const f = await printOf(key), all = [...ways, { k: 'code', w: await wrap((await readCode(code)).secret, 'code', v.owner, key) }].map(w => ({ ...w, f }));
  await vault.addWays(all); if (password) await keepPassword(password, key, v.owner); await vault.open(key);
  const old = document.querySelector('.sheet'); if (old) old.remove();
  show(art() + steps(2) + '<h1>' + Hx('SayLockingWhatYouKeptBefore', "Locking what you kept before") + '</h1><div class="bar"><i id="bar"></i></div>');
  const moved = await vault.moveOld((n, all) => { const b = $('bar'); if (b) b.style.width = Math.round(100 * n / Math.max(1, all)) + '%'; });
  show(art() + steps(2) + '<h1>' + Hx('SayOnlyYouCanOpenThemNow', "Only you can open them now") + '</h1><p>' + (moved ? (moved === 1 ? Hx('SayThePasswordYouKeptBeforeIsLockedWithYourOwnK3vno', "The password you kept before is locked with your own key.") : Hx('SayThePasswordsYouKeptBeforeAreLockedWithYourOw0n34', "The {} passwords you kept before are locked with your own key.", moved)) + ' ' : '')
    + Hx('SayTheyLockByThemselvesAfterTenMinutesWithoutYo8545', "They lock by themselves after ten minutes without you, and when this computer sleeps.") + '</p><button class="btn wide" id="all">' + Hx('SaySeeMyPasswords', "See my passwords") + '</button><button class="quiet" id="end">' + Hx('SayClose', "Close") + '</button>');
  tell({ type: 'opened' }); on('all', async () => { location.href = 'passwords.html'; }); on('end', async () => { window.close(); });
}

// ---- opening it ----
async function opened(key) {
  await vault.open(key); if (asker) return chosen(); const a = $('art'); if (a) { a.classList.remove('busy'); a.classList.add('open'); }
  if (asked.get('copy')) {
    const e = await vault.entry(asked.get('copy')); if (!e) return fail(new Error(Tx('SayThatCredentialIsNotInYourVault6x4i', "That {credential} is not in your {vault}.")));
    const code = asked.get('what') === 'code' && await codeOf(e.otp);
    await navigator.clipboard.writeText(code ? code.code : e.password || ''); show(art('open') + '<h1>' + (code ? Hx('SayCodeCopied', "Code copied") : Hx('SayPasswordCopied', "Password copied")) + '</h1><p>' + esc(e.title) + '</p>'); setTimeout(() => window.close(), 1100);
  }
  if (into) { const r = await tell({ type: 'putFirst', word: asked.get('fill') }); if (!r || !r.ok) return show(notFilled((r && r.error) || Tx('SayNoSignInFieldOnThisPage5744', "No sign-in field on this page"))); }
  await tell({ type: 'opened', tab: into ? 0 : Number(asked.get('tab')) || 0, site: from ? from.base : '' });
  if (asked.get('then') === 'passwords') { location.replace('passwords.html' + (asked.get('panel') ? '?panel=' + encodeURIComponent(asked.get('panel')) : '')); return; }
  if (!asked.get('copy')) setTimeout(() => window.close(), 450);
}
function openView(v, pass) {
  const passkey = v.ways.some(w => w.k === 'passkey');
  show((asker ? question() : art() + '<h1>' + (into ? into.what === 'code' ? Hx('SayYourSignInCodeFor146r', "Your sign-in code for {}", esc(into.host)) : Hx('SayYourPasswordFor2f8z', "Your password for {}", esc(into.host)) : Hx('SayOpenYourPasswords', "Open your passwords")) + '</h1>' + (into && into.user ? '<p>' + esc(into.user) + '</p>' : from ? '<p>' + Hx('SayYouHaveOneFor7w1i', "You have one for {}.", '<b>' + esc(from.host) + '</b>') + '</p>' : '')) + (pass ? '<form class="form" id="mypass"><label>' + Hx('SayThePasswordOfThisComputer', "The password of this computer") + '<input class="field" type="password" name="p" autocomplete="current-password" required></label><button class="btn wide">' + Hx('SayOpen', "Open") + '</button></form>' : '')
    + (passkey ? '<button class="' + (pass ? 'quiet' : 'btn wide') + '" id="go">' + touch() + '</button>' : '') + (pass || passkey ? '' : '<p>' + Hx('SayThisComputerHasNoWayInYet7gui', "This computer has no way in yet.") + '</p>') + '<button class="' + (pass || passkey ? 'quiet' : 'btn wide') + '" id="code">' + Hx('SayUseMyRecoveryCode', "Use my recovery code") + '</button>' + (asker ? '<button class="btn wide line" id="no">' + Hx('SayNo', "No") + '</button>' : ''));
  on('no', refused); const ask = async () => { busy(true); const got = await askPasskey(v.ways); busy(false); await opened(await unwrap(got.secret, 'passkey', v.owner, got.way.w)); };
  on('go', ask); on('code', async () => codeView(v));
  if (pass) { $('mypass').onsubmit = async e => { e.preventDefault(); busy(true); try { await opened(await byPassword(e.target.p.value, pass, v.owner)); } catch (x) { fail(x); e.target.p.select(); } }; f0(); } else if (passkey && !asked.get('wait') && !asker) inFront().then(() => { if ($('go')) $('go').click(); });
}
function codeView(v) {
  show(art() + '<h1>' + Hx('SayYourRecoveryCode', "Your recovery code") + '</h1><form class="form" id="typed"><label>' + Hx('SayThe32LettersAndDigitsYouPrinted0awa', "The 32 letters and digits you printed") + '<textarea class="field mono" name="c" rows="2" autocomplete="off" spellcheck="false" placeholder="' + Hx('SayXXXXXXXXXXXXXXXX57hx', "XXXX-XXXX-XXXX-XXXX-…") + '" required></textarea></label><button class="btn wide">' + Hx('SayOpen', "Open") + '</button></form><button class="quiet" id="lost">' + Hx('SayIHaveLostIt', "I have lost it") + '</button>');
  f0(); $('typed').c.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('typed').requestSubmit(); } };
  $('typed').onsubmit = async e => {
    e.preventDefault(); $('err').textContent = ''; const code = await readCode(e.target.c.value), way = v.ways.find(w => w.k === 'code');
    if (!code) return fail(new Error(Tx('SayThereIsASlipInItItHas32LettersAndDigitsInEig3o1g', "There is a slip in it. It has 32 letters and digits, in eight groups of four.")));
    let key; try { key = await unwrap(code.secret, 'code', v.owner, way.w); } catch (x) { return fail(new Error(Tx('SayThatIsARecoveryCodeAndNotTheOneOfThisVault5k6w', "That is a recovery code, and not the one of this {vault}."))); }
    try { await vault.open(key); addView(v, key); } catch (x) { fail(x); }
  };
  on('lost', async () => lostView(v));
}
// Open by its recovery code: this computer gets a way in of its own, so that the paper goes back into its drawer
function addView(v, key) {
  show(art('open') + '<h1>' + Hx('SayItIsOpen', "It is open") + '</h1><p>' + Hx('SayGiveThisComputerItsOwnWayInAndYouWontNeedThe6s9h', "Give this computer its own way in, and you won't need the code here again.") + '</p><button class="btn wide" id="go">' + touch() + '</button><button class="quiet" id="mine">' + Hx('SayUseAPasswordOfMyOwnInstead', "Use a password of my own instead") + '</button><button class="quiet" id="no">' + Hx('SayNotNow', "Not now") + '</button>');
  on('go', async () => { const { secret, had, ...way } = await makePasskey({ base: await server(), owner: v.owner, handle: (await account()).member.handle, ways: v.ways }); if (!had) await vault.addWays([{ ...way, n: wayName(), f: await printOf(key), w: await wrap(secret, 'passkey', v.owner, key) }]); await opened(key); });
  on('mine', async () => { show(art('open') + '<h1>' + Hx('SayChooseAPasswordForThisComputer', "Choose a password for this computer") + '</h1>' + passwordForm(Hx('SaySave', "Save"))); onPassword(async p => { await keepPassword(p, key, v.owner); await opened(key); }); });
  on('no', async () => opened(key));
}
function lostView(v) {
  const n = v.rows.length; show(art() + '<h1>' + Hx('SayThenNobodyCanOpenThem', "Then nobody can open them") + '</h1><p>' + Hx('SayTryEveryComputerYouUsedFirstOneOfThemMayStil37yn', "Try every computer you used first: one of them may still open your {vault}. If none does, all you can do is begin again with an empty one.") + (n ? ' ' + (n === 1 ? Hx('SayThe1PasswordInItIsGoneForGood357r', "The 1 password in it is gone for good.") : Hx('SayThePasswordsInItAreGoneForGood97ow', "The {} passwords in it are gone for good.", n)) : '') + '</p>'
    + '<form class="form" id="again">' + (n ? '<label>' + (n === 1 ? Hx('SayType1ToRemoveIt0eqz', "Type 1 to remove it") : Hx('SayTypeToRemoveThem4pv3', "Type {} to remove them", n)) + '<input class="field mono" name="w" autocomplete="off" required></label>' : '') + '<button class="btn wide">' + Hx('SayBeginAgain', "Begin again") + '</button></form><button class="quiet" id="back">' + Hx('SayBack', "Back") + '</button>');
  on('back', async () => openView(v, null));
  $('again').onsubmit = async e => { e.preventDefault(); if (n && e.target.w.value.trim() !== String(n)) return fail(new Error(Tx('SayTypeToGoOn9a4j', "Type {} to go on.", n))); try { begin(await vault.startAgain()); } catch (x) { fail(x); } };
}

// ---- one that goes into a page ----
let into = null, from = null;      // from: the site in front, where it has one. The passkey given here is a yes for that site too, so nobody is asked twice
const ranOut = () => art() + '<h1>' + Hx('SayThatHasRunOut58t6', "That has run out.") + '</h1>', notFilled = why => art() + '<h1>' + Hx('SayItCouldNotBeFilledIn', "It could not be filled in") + '</h1><p>' + esc(why || '') + '</p>';

// ---- an AI model that asks to sign in ----
let asker = null, settled = false;
const question = () => '<div class="from">' + avatar({ name: asker.who }, 64) + '<span class="to"><img src="' + esc(chrome.runtime.getURL('/_favicon/') + '?pageUrl=' + encodeURIComponent('https://' + asker.host) + '&size=64') + '" alt=""></span></div><h1>' + Hx('SayAsksToSignInTo1nh6', "{} asks to sign in to {}", esc(asker.who), '<b>' + esc(asker.host) + '</b>') + '</h1>'
  + (asker.why ? '<p class="why">' + Hx('SayItSays4jqv', "It says: {}", '<q>' + esc(asker.why) + '</q>') + '</p>' : '') + '<p>' + Hx('SaySayYesAndTheFormInTheTabIsFilledInAndSentItI7f8p', "Say yes and the {form} in the tab {} is filled in and sent. It is not told your password.", '<b>' + esc(asker.title || asker.host) + '</b>') + '</p>';
async function refused() { settled = true; await tell({ type: 'refuse', id: asked.get('ask') }); window.close(); }
addEventListener('pagehide', () => { if (asker && !settled) tell({ type: 'refuse', id: asked.get('ask') }); });      // (closed without a word: no)
async function chosen() {
  const now = await tell({ type: 'asked', id: asked.get('ask') }); if (settled || !now || !now.host) { settled = true; return show(ranOut()); } asker = now; const rows = asker.rows || [];
  const go = async id => { settled = true; const r = await tell({ type: 'signIn', ask: asked.get('ask'), entry: id }); if (r && r.ok) { show(art('open') + '<h1>' + Hx('SaySigningIn', "Signing in") + '</h1><p>' + esc(asker.host) + '</p>'); return setTimeout(() => window.close(), 900); } show(notFilled(r && r.error)); };
  if (!rows.length) { settled = true; await tell({ type: 'refuse', id: asked.get('ask'), answer: 'none' }); return show(art('open') + '<h1>' + Hx('SayYouKeepNoneFor84zd', "You keep none for {}", esc(asker.host)) + '</h1><p>' + Hx('SayItWasToldSoSignInYourselfAndMenchForChromeAs5xyb', "It was told so. Sign in yourself, and {Mench for Chrome} asks to keep it.") + '</p>'); }
  if (rows.length === 1) return go(rows[0].id);
  show(question() + '<div class="picks">' + rows.map(r => '<button class="pickone" data-pick="' + esc(r.id) + '">' + avatar({ name: r.username || r.title }, 34) + '<span><b>' + esc(r.username || r.title) + '</b><small>' + esc([r.username ? r.title : '', r.space].filter(Boolean).join(' · ')) + '</small></span></button>').join('') + '</div><button class="btn wide line" id="no">' + Hx('SayNo', "No") + '</button>'); on('no', refused);
  for (const b of main.querySelectorAll('[data-pick]')) b.onclick = () => go(b.dataset.pick);
}

(async () => {
  await ready(); document.title = Tx('SayMench', "{Mench}");
  if (asked.get('ask')) { asker = await tell({ type: 'asked', id: asked.get('ask') }); if (!asker || !asker.host) { asker = null; return show(ranOut()); } setTimeout(() => { if (!settled) { settled = true; show(ranOut()); } }, asker.left); }
  if (asked.get('fill')) { into = await tell({ type: 'first', word: asked.get('fill') }); if (!into || !into.host) { into = null; return show(ranOut()); } }
  if (!asker && !into && asked.get('tab')) { const t = await chrome.tabs.get(Number(asked.get('tab'))).catch(() => null); if (t && t.url && await vault.has(t.url)) from = siteOf(t.url); }
  const v = await vault.kept({ fresh: true }), { pass } = await chrome.storage.local.get('pass');
  if (!v.connected || !v.allowed) return show(art() + '<h1>' + Hx('SayYourVaultDidNotOpen8jl6', "Your {vault} did not open.") + '</h1><p>' + esc(v.why || Tx('SayThisBrowserIsNotConnectedToMench3uv5', "This browser is not connected to {Mench}")) + '</p>');
  if (!v.ways.length) begin(v); else openView(v, pass && pass.f === v.ways[0].f ? pass : null);
})().catch(fail);
