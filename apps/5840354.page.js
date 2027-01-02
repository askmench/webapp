  /* Credentials: how many the member's vault holds and how it opens. What is in it opens in Mench for Chrome alone, with their own key
     (extension/vault.js): this page shows none of it, and could not. Until a member has made that key, the ones they kept before are listed here
     under the site's own: Copy puts a password on the clipboard without showing it, Show writes it out and hides it again after half a minute. */
  let vaultRows = []; const vault = { q: '' };
  const vHost = u => String(u || '').replace(/^[a-z]+:\/\//i, '').replace(/[/?#].*$/, '');
  const vRow = x => '<li data-vid="' + esc(x.id) + '" data-vsay="' + esc((x.title + ' ' + x.username + ' ' + x.url).toLowerCase()) + '"><span class="vmain"><b>' + esc(x.title) + '</b><span class="dim">' + esc([x.username, vHost(x.url)].filter(Boolean).join(' · ')) + '</span><code class="vsecret" hidden></code></span>'
    + (x.username ? '<button type="button" class="btn small line" data-vcopyname>' + Hx('SayCopyUserName', "Copy user name") + '</button>' : '')
    + (x.password ? '<button type="button" class="btn small line" data-vcopy>' + Hx('SayCopyPassword', "Copy password") + '</button><button type="button" class="btn small line" data-vshow>' + Hx('SayShow', "Show") + '</button>' : x.notes ? '<button type="button" class="btn small line" data-vshow>' + Hx('SayShow', "Show") + '</button>' : '')
    + '<button type="button" class="tdots" data-vdrop aria-label="' + Hx('SayRemove34is', "Remove {}", esc(x.title)) + '" title="' + Hx('SayRemove34is', "Remove {}", esc(x.title)) + '">' + icon('times') + '</button></li>';
  const vaultPaint = r => { vaultRows = r.rows; const l = $('vlist'), h = document.querySelector('[data-vtotal]'); if (h) h.textContent = n(r.total);
    if (l) l.innerHTML = r.rows.map(vRow).join(''); vaultFit(); };
  const vaultSend = async body => { const r = await post('/api/vault', body).catch(() => null); if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return null; } return r; };
  // The page of all passwords, in the extension of this browser; where there is none, the page it is had from
  async function vaultOpen(add = false) { const r = await late('mfcAsk', 'vault', { add }); if (!r || !r.ok) go(urlOf('chromeext')); }
  document.addEventListener('click', async e => {
    const there = e.target.closest('[data-vopen]'); if (there) { e.preventDefault(); there.disabled = true; await vaultOpen(); there.disabled = false; return; }
    const li = e.target.closest('#vlist li[data-vid]'); if (!li) return;
    const x = vaultRows.find(v => v.id === li.dataset.vid); if (!x) return;
    const copy = async (t, said) => { try { await navigator.clipboard.writeText(t); toast(said); } catch (err) { toast(Tx('SayTheClipboardIsClosedToThisPageUseShow4xb9', "The clipboard is closed to this page: use {[Show]}")); } };
    if (e.target.closest('[data-vcopyname]')) return copy(x.username, Tx('SayUserNameCopied', "User name copied"));
    if (e.target.closest('[data-vcopy]')) { const r = await vaultSend({ reveal: x.id }); if (r) copy(r.password, Tx('SayPasswordCopied', "Password copied")); return; }
    if (e.target.closest('[data-vshow]')) { const box = li.querySelector('.vsecret'), b = e.target.closest('[data-vshow]');
      if (!box.hidden) { box.hidden = true; box.textContent = ''; b.textContent = Tx('SayShow', "Show"); return; }
      const r = await vaultSend({ reveal: x.id }); if (!r) return;
      box.textContent = [r.password, r.notes].filter(Boolean).join('\n'); box.hidden = false; b.textContent = Tx('SayHide', "Hide");
      setTimeout(() => { if (!box.hidden) { box.hidden = true; box.textContent = ''; b.textContent = Tx('SayShow', "Show"); } }, Math.min(30, Number(decides('SecondsAPasswordIsShown')) || 30) * 1000); return; }      // (Mench makes it shorter, and never longer)
    if (e.target.closest('[data-vdrop]')) { if (!(await sure(Tx('SayRemoveFromYourVault18sc', "Remove {} from your {vault}?", x.title), Tx('SayRemoveIt', "Remove it"), Tx('SayItCannotBeBroughtBackFromHere85p8', "It cannot be brought back from here.")))) return;
      goneTell(li, { stays: true, to: '/api/vault', body: { remove: x.id }, says: Tx('SayRemovedFromYourVault', "Removed from your {vault}"), yes: r => { vaultPaint(r); shownOver(Date.now()); } }); }
  });
  // the ones that fit what is typed; where none does, that is said (page/narrow.js). In Drive too, whose folder Credentials this is
  function vaultFit() {
    const w = low(vault.q).split(/\s+/).filter(Boolean), all = [...document.querySelectorAll('#vlist li[data-vid]')], none = $('vnone'); if (!none) return;
    for (const li of all) li.hidden = !w.every(x => li.dataset.vsay.includes(x)); none.innerHTML = all.length && all.every(li => li.hidden) ? nothingFits() : '';
  }
  narrows(['vault', 'drive'], { in: vault, redraw: vaultFit, keys: { q: { when: () => !!$('vlist') } } });
  document.addEventListener('input', e => { if (e.target.matches('[data-vfind]')) { vault.q = e.target.value; vaultFit(); } });
  // The vault, as its own app and as Drive's Credentials folder
  const vWay = w => '<li><span class="mfcb">' + icon(w.kind === 'code' ? 'file-invoice' : 'key') + '</span><span class="mfcw"><b>' + (w.kind === 'code' ? Hx('SayYourRecoveryCode', "Your recovery code") : esc(w.name || Tx('SayAPasskey', "A passkey"))) + '</b><small class="dim">' + Hx('SaySince9o0d', "Since {}", esc(new Date(w.at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }))) + '</small></span></li>';
  const vaultBody = r => (vaultRows = r.rows, ready = (was => () => { if (was) was(); vaultFit(); })(ready), '<section class="vlock"><span class="vart">' + icon('lock') + '</span><div><h2>' + (r.locked ? Hx('SayOnlyYouCanOpenThese', "Only you can open these") : Hx('SayLockTheseSoOnlyYouCanOpenThem064e', "Lock these, so only you can open them")) + '</h2><p>'
      + (r.locked ? Hx('SayMenchKeepsYourCredentialsLockedAndCannotRead3iwn', "{Mench} keeps your {credentials} locked and cannot read one. They open in {Mench for Chrome}, with your passkey or your recovery code.")
        : r.total ? Hx('SayMenchsServerCanStillReadTheYouKeptHereOpenTh4pfd', "{Mench}'s server can still read the {} you kept here. Open them in {Mench for Chrome} and it locks them with a key that only you have.", n(r.total)) : Hx('SayYourVaultLivesInMenchForChromeItKeepsAPasswo6sx8', "Your {vault} lives in {Mench for Chrome}. It keeps a password when you sign in somewhere, locks it with a key that only you have, and fills it in the next time."))
      + '</p><button type="button" class="btn" data-vopen>' + Hx('SayOpenMyPasswords', "Open my passwords") + '</button></div></section>'
      + (r.locked ? '<section class="vways"><h3>' + Hx('SayHowItOpens', "How it opens") + '</h3><ul class="mfclist">' + r.ways.map(vWay).join('') + '</ul></section>'
        : r.rows.length ? '<div class="vbar"><div class="tfind">' + icon('search') + '<input type="search" class="field" data-vfind value="' + esc(vault.q) + '" placeholder="' + Hx('SaySearchYourCredentials', "Search your {credentials}") + '" aria-label="' + Hx('SaySearchYourCredentials', "Search your {credentials}") + '" autocomplete="off"></div></div><ul class="vlist" id="vlist">' + r.rows.map(vRow).join('') + '</ul><div id="vnone"></div>' : ''));
  views.vault = async () => {
    if (!ME) return signInFirst();
    document.title = W('Credentials') + ' | ' + SITE.name;
    const r = await get('/api/vault');
    if (!r || r.error || !r.rows) return appHead('Credentials') + empty(Tx('SayTheVaultIsClosed', "The {vault} is closed"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    return appHead('Credentials', '<b class="hnum" data-vtotal>' + n(r.total) + '</b>') + vaultBody(r);
  };
