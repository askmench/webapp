  /* Credentials (Shervin, 11 and 12 December): the member's vault. The list shows every credential by its name, its user
     name and its site; a password is never on the page until it is asked for, one at a time: Copy puts it on the clipboard
     without showing it, Show writes it out and hides it again after half a minute. Add one by hand, or bring in an export
     or pasted cells: the server says what it found before anything is kept. Removing one is asked once more. */
  let vaultRows = [];
  const vHost = u => String(u || '').replace(/^[a-z]+:\/\//i, '').replace(/[/?#].*$/, '');
  const vRow = x => '<li data-vid="' + esc(x.id) + '" data-vsay="' + esc((x.title + ' ' + x.username + ' ' + x.url).toLowerCase()) + '"><span class="vmain"><b>' + esc(x.title) + '</b><span class="dim">' + esc([x.username, vHost(x.url)].filter(Boolean).join(' · ')) + '</span><code class="vsecret" hidden></code></span>'
    + (x.username ? '<button type="button" class="btn small line" data-vcopyuser>' + Hx('SayCopyUser', "Copy user") + '</button>' : '')
    + (x.password ? '<button type="button" class="btn small line" data-vcopy>' + Hx('SayCopyPassword', "Copy password") + '</button><button type="button" class="btn small line" data-vshow>' + Hx('SayShow', "Show") + '</button>' : x.notes ? '<button type="button" class="btn small line" data-vshow>' + Hx('SayShow', "Show") + '</button>' : '')
    + '<button type="button" class="tdots" data-vdrop aria-label="' + Hx('SayRemove34is', "Remove {}", esc(x.title)) + '" title="' + Hx('SayRemove34is', "Remove {}", esc(x.title)) + '">' + icon('times') + '</button></li>';
  const vaultPaint = r => { vaultRows = r.rows; const l = $('vlist'), h = document.querySelector('[data-vtotal]'); if (h) h.textContent = n(r.total); menuNums(true);      // the number beside Credentials in the menu follows at once
    if (l) l.innerHTML = r.rows.map(vRow).join('') || '<li class="mmnone">' + Hx('SayYourVaultIsEmptyAddACredentialOrBringInAnExp3cgg', "Your vault is empty. Add a credential, or bring in an export.") + '</li>'; };
  const vaultSend = async body => { const r = await post('/api/vault', body).catch(() => null); if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return null; } return r; };
  function vaultAdd() {
    const d = document.createElement('dialog'); d.className = 'dlg wr vdlg'; d.setAttribute('aria-label', Tx('SayAddACredential', "Add a credential"));
    const f = (k, label, type) => '<label class="vf"><span>' + label + '</span>' + (type === 'area' ? '<textarea class="field" name="' + k + '" rows="3"></textarea>' : '<input class="field" name="' + k + '" type="' + (type || 'text') + '" autocomplete="off" spellcheck="false">') + '</label>';
    d.innerHTML = '<form method="dialog" class="sortform"><div class="dhead"><b>' + Hx('SayAddACredential', "Add a credential") + '</b><button type="button" class="tdots" data-vclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + f('title', Hx('SayName', "Name")) + f('url', Hx('SaySiteOrAddress', "Site or address")) + f('username', Hx('SayUserNameOrEmail', "User name or email")) + f('password', Hx('SayPassword', "Password"), 'password') + f('notes', Hx('SayNotes', "Notes"), 'area')
      + '<p class="err" data-msg role="status"></p><div class="dfoot"><span></span><span><button type="button" class="btn line" data-vclose>' + Hx('SayCancel', "Cancel") + '</button> <button type="button" class="btn" data-vsave>' + Hx('SayKeepItInMyVault', "Keep it in my vault") + '</button></span></div></form>';
    document.body.appendChild(d); d.showModal(); d.addEventListener('close', () => d.remove());
    d.addEventListener('click', async e => { if (e.target.closest('[data-vclose]')) return d.close();
      if (!e.target.closest('[data-vsave]')) return; e.preventDefault();
      const one = Object.fromEntries(['title', 'url', 'username', 'password', 'notes'].map(k => [k, d.querySelector('[name=' + k + ']').value]));
      const r = await post('/api/vault', { add: [one] }).catch(() => null);
      if (!r || !r.ok) return void (d.querySelector('[data-msg]').textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      d.close(); vaultPaint(r); toast(r.added ? Tx('SayKeptInYourVault', "Kept in your vault") : Tx('SayThatOneIsInYourVaultAlready', "That one is in your vault already")); });
  }
  function vaultImport() {
    const d = document.createElement('dialog'); d.className = 'dlg wr vdlg'; d.setAttribute('aria-label', Tx('SayBringCredentialsIn', "Bring credentials in")); let text = '';
    d.innerHTML = '<form method="dialog" class="sortform"><div class="dhead"><b>' + Hx('SayBringCredentialsIn', "Bring credentials in") + '</b><button type="button" class="tdots" data-vclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<p class="dim">' + Hx('SayChooseTheFileAPasswordManagerExportedLastPas3tgc', "Choose the file a password manager exported (LastPass, Apple Passwords, Chrome, Bitwarden: a .csv), or copy the cells of your spreadsheet and paste them here, headings included. Nothing is kept until you say so, and no AI is shown any of it.") + '</p>'
      + '<p><input type="file" data-vfile accept=".csv,.tsv,.txt,text/csv,text/plain"></p><textarea class="field vpaste" data-vpaste rows="6" spellcheck="false" placeholder="' + Hx('SayOrPasteTheCellsHere', "Or paste the cells here") + '"></textarea>'
      + '<div class="vfound" data-vfound aria-live="polite"></div><p class="err" data-msg role="status"></p>'
      + '<div class="dfoot"><span></span><span><button type="button" class="btn line" data-vclose>' + Hx('SayCancel', "Cancel") + '</button> <button type="button" class="btn line" data-vread>' + Hx('SaySeeWhatIsInIt', "See what is in it") + '</button> <button type="button" class="btn" data-vkeep hidden>' + Hx('SayKeepThemInMyVault', "Keep them in my vault") + '</button></span></div></form>';
    document.body.appendChild(d); d.showModal(); d.addEventListener('close', () => { text = ''; d.remove(); });
    const say = w => { d.querySelector('[data-msg]').textContent = w; };
    d.addEventListener('change', async e => { const f = e.target.matches('[data-vfile]') && e.target.files[0]; if (!f) return;
      if (/\.(xlsx?|numbers)$/i.test(f.name)) return say(Tx('SayASpreadsheetFileCannotBeReadHereYetOpenItCop7jqe', "A spreadsheet file cannot be read here yet. Open it, copy its cells and paste them below, or save it as CSV."));
      d.querySelector('[data-vpaste]').value = await f.text(); d.querySelector('[data-vread]').click(); });
    d.addEventListener('click', async e => { if (e.target.closest('[data-vclose]')) return d.close();
      if (e.target.closest('[data-vread]')) { e.preventDefault(); say(''); text = d.querySelector('[data-vpaste]').value; if (!text.trim()) return say(Tx('SayChooseAFileOrPasteSomeCellsFirst', "Choose a file or paste some cells first"));
        const r = await post('/api/vault', { read: text }).catch(() => null); const keep = d.querySelector('[data-vkeep]'); keep.hidden = true;
        if (!r || !r.ok) return say((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
        const c = r.columns, col = (k, label) => '<li><b>' + label + '</b> ' + (c[k] ? (r.headed ? esc(c[k]) : Hx('SayColumn3id9', "column {}", esc(c[k]))) : '<span class="dim">' + Hx('SayNone9j2t', "none") + '</span>') + '</li>';
        d.querySelector('[data-vfound]').innerHTML = '<p><b>' + Hx('SayCredentialsFound30ho', "Credentials found: {}", n(r.found)) + '</b>' + (r.noPassword ? ' <span class="dim">' + Hx('SayOfThemWithoutAPassword49t2', "{} of them without a password", n(r.noPassword)) + '</span>' : '') + '</p>'
          + '<ul class="vcols">' + col('title', Hx('SayName', "Name")) + col('url', Hx('SaySite', "Site")) + col('username', Hx('SayUserName', "User name")) + col('password', Hx('SayPassword', "Password")) + col('notes', Hx('SayNotes', "Notes")) + '</ul>'
          + '<p class="dim">' + Hx('SayTheFirstFew6n84', "The first few:") + ' ' + r.sample.map(s => esc(s.title) + (s.username ? ' (' + esc(s.username) + ')' : '')).join(', ') + '</p>';
        keep.hidden = false; return; }
      if (e.target.closest('[data-vkeep]')) { e.preventDefault(); const b = e.target.closest('[data-vkeep]'); b.disabled = true;
        const r = await post('/api/vault', { import: text }).catch(() => null); b.disabled = false;
        if (!r || !r.ok) return say((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
        d.close(); vaultPaint(r); toast(Tx('SayKeptInYourVault1xh4', "{} kept in your vault", n(r.added)) + (r.same ? ' · ' + Tx('SayWereThereAlready4jeu', "{} were there already", n(r.same)) : '')); } });
  }
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-vadd]')) { e.preventDefault(); return vaultAdd(); }
    if (e.target.closest('[data-vimport]')) { e.preventDefault(); return vaultImport(); }
    const li = e.target.closest('#vlist li[data-vid]'); if (!li) return;
    const x = vaultRows.find(v => v.id === li.dataset.vid); if (!x) return;
    const copy = async (t, said) => { try { await navigator.clipboard.writeText(t); toast(said); } catch (err) { toast(Tx('SayTheClipboardIsClosedToThisPageUseShow4xb9', "The clipboard is closed to this page: use Show")); } };
    if (e.target.closest('[data-vcopyuser]')) return copy(x.username, Tx('SayUserNameCopied', "User name copied"));
    if (e.target.closest('[data-vcopy]')) { const r = await vaultSend({ reveal: x.id }); if (r) copy(r.password, Tx('SayPasswordCopied', "Password copied")); return; }
    if (e.target.closest('[data-vshow]')) { const box = li.querySelector('.vsecret'), b = e.target.closest('[data-vshow]');
      if (!box.hidden) { box.hidden = true; box.textContent = ''; b.textContent = Tx('SayShow', "Show"); return; }
      const r = await vaultSend({ reveal: x.id }); if (!r) return;
      box.textContent = [r.password, r.notes].filter(Boolean).join('\n'); box.hidden = false; b.textContent = Tx('SayHide', "Hide");
      setTimeout(() => { if (!box.hidden) { box.hidden = true; box.textContent = ''; b.textContent = Tx('SayShow', "Show"); } }, 30000); return; }
    if (e.target.closest('[data-vdrop]')) { if (!(await sure(Tx('SayRemoveFromYourVault18sc', "Remove {} from your vault?", x.title), Tx('SayRemoveIt', "Remove it"), Tx('SayItCannotBeBroughtBackFromHere85p8', "It cannot be brought back from here.")))) return;
      const r = await vaultSend({ remove: x.id }); if (r) { vaultPaint(r); toast(Tx('SayRemovedFromYourVault', "Removed from your vault")); } }
  });
  document.addEventListener('input', e => { if (!e.target.matches('[data-vfind]')) return; const w = e.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const li of document.querySelectorAll('#vlist li[data-vid]')) li.hidden = !w.every(x => li.dataset.vsay.includes(x)); });
  // The vault, as its own app and as Drive's Credentials folder (Shervin, 13 December 2026, 7:41 pm: "add credentials to the
  // drive types ... they should be able to import them" from either): the same list, search, Add and Bring in
  const vaultBody = r => '<p class="sample">' + Hx('SayEachCredentialIsLockedOnTheLedgerAndOpenedOn56qa', "Each credential is locked on the ledger and opened only for you. A password is fetched when you copy or show it, one at a time.") + '</p>'
      + '<div class="vbar"><div class="tfind">' + icon('search') + '<input type="search" class="field" data-vfind placeholder="' + Hx('SaySearchYourCredentials', "Search your credentials") + '" aria-label="' + Hx('SaySearchYourCredentials', "Search your credentials") + '" autocomplete="off"></div>'
      + '<button type="button" class="btn small" data-vadd>' + icon('plus') + '<span>' + Hx('SayAdd', "Add") + '</span></button><button type="button" class="btn small line" data-vimport>' + icon('upload') + '<span>' + Hx('SayBringIn', "Bring in") + '</span></button></div>'
      + '<ul class="vlist" id="vlist">' + (r.rows.map(vRow).join('') || '<li class="mmnone">' + Hx('SayYourVaultIsEmptyAddACredentialOrBringInAnExp3cgg', "Your vault is empty. Add a credential, or bring in an export.") + '</li>') + '</ul>';
