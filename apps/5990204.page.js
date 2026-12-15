  /* Drive (Shervin, 12 December 2026, 4:08 pm): a member's files and the sheets, documents and presentations they opened of
     a post, read from the ledger (apps/5990204.js). A post opened with one of those apps shows that shortcut under it from then
     on, for everyone who can open the post; a signed-in member is also offered the ones not opened yet, more quietly, and
     opening one is what writes it. The apps are named and drawn by their own users on the ledger. */
  const driveHref = (a, tag) => '/' + String(a.handle).toLowerCase() + '/' + encodeURIComponent(tag);
  const driveBar = p => { const list = p.drive || []; if (!list.length) return '';
    const on = list.filter(a => a.on), off = list.filter(a => !a.on);
    return '<div class="drvbar" aria-label="' + esc(W('Drive')) + '">' + on.map(a => '<a class="drvchip on" href="' + driveHref(a, p.hashtag) + '">' + coverIcon(a.cover, 'file') + '<span>' + esc(a.name) + '</span></a>').join('')
      + off.map(a => '<a class="drvchip" href="' + driveHref(a, p.hashtag) + '" title="' + Hx('SayOpenThisPostAs9b7v', "Open this post as {}", esc(a.name)) + '">' + icon('plus') + '<span>' + esc(a.name) + '</span></a>').join('') + '</div>'; };
  const drv = { tab: '' };
  const drvRow = x => x.kind === 'user'
    ? '<li class="duser"><a class="drvmain" href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '"><span class="drvth">' + (/^https?:\/\/|^\//.test(x.cover || '') ? '<img class="drvth" src="' + esc(x.cover) + '" alt="" loading="lazy">' : coverIcon(x.cover, 'user')) + '</span><span class="drvn"><b>' + esc(x.name) + '</b><small class="dim">@' + esc(x.handle) + '</small></span></a><time class="dim">' + (x.at ? ago(x.at) : '') + '</time></li>'
    : x.kind === 'post'
    ? '<li class="dpost"><a class="drvmain" href="/' + esc(x.hashtag) + '"><span class="drvth">' + icon('hashtag') + '</span><span class="drvn"><b>' + esc(x.title) + '</b><small class="dim">#' + esc(x.hashtag) + '</small></span></a><time class="dim">' + (x.at ? ago(x.at) : '') + '</time></li>'
    : x.kind === 'data'
    ? '<li class="file"><a class="drvmain" href="' + urlOf('mydata') + '"><span class="drvth">' + icon('box-archive') + '</span><span class="drvn"><b>' + esc(x.name) + '</b><small class="dim">' + Hx('SayKeptSealedItOpensOnlyForYou5flo', "Kept sealed: it opens only for you") + ' · ' + mdBytes(x.bytes) + '</small></span></a><time class="dim">' + (x.at ? ago(x.at) : '') + '</time>' + (x.url ? '<a class="btn small line" href="' + esc(x.url) + '" target="_blank" rel="noopener" download>' + Hx('SayDownload', "Download") + '</a>' : '') + '</li>'
    : x.kind === 'file'
    ? '<li class="file"><a class="drvmain" href="/@' + esc(x.handle) + '">' + (x.file === 'photo' && x.url ? '<img class="drvth" src="' + esc(x.url) + '" alt="" loading="lazy">' : '<span class="drvth">' + icon(x.file === 'video' ? 'play' : x.file === 'audio' ? 'volume' : 'image') + '</span>') + '<span class="drvn"><b>' + esc(x.name) + '</b><small class="dim">' + esc(x.about || '') + '</small></span></a><time class="dim">' + (x.at ? ago(x.at) : '') + '</time>' + (x.url ? '<a class="btn small line" href="' + esc(x.url) + '" target="_blank" rel="noopener">' + Hx('SayOpenFile', "Open file") + '</a>' : '') + '</li>'
    : '<li class="cut"><a class="drvmain" href="' + driveHref(x.app, x.hashtag) + '"><span class="drvth">' + coverIcon(x.app.cover, 'file') + '</span><span class="drvn"><b>' + esc(x.title) + '</b><small class="dim">' + esc(x.app.name) + ' · #' + esc(x.hashtag) + '</small></span></a><time class="dim">' + (x.at ? ago(x.at) : '') + '</time>' + (x.cut === null || x.kind === 'agreements' ? '' : '<button type="button" class="btn small line" data-drvx="' + esc(x.cut || x.id) + '" aria-label="' + Hx('SayTakeOutOfYourDrive4w4v', "Take {} out of your Drive", esc(x.title)) + '">' + icon('times') + '</button>') + '</li>';
  const driveView = async () => {
    if (!ME) return signInFirst();
    document.title = W('Drive') + ' | ' + SITE.name;
    const want = new URLSearchParams(location.search).get('tab') || '';
    const r = await get('/api/drive?n=40' + (want ? '&tab=' + encodeURIComponent(want) : ''));
    if (!r || !r.rows) return appHead('Drive') + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    drv.tab = r.tab;
    const vault = r.tab === 'credentials' ? await get('/api/vault').catch(() => null) : null;
    if (vault && vault.rows) vaultRows = vault.rows;
    // Files and folders (Shervin, 12 December, 4:43 pm): the Drive opens on its folders, each with how many it holds, and
    // the newest of everything under them; inside a folder, the way back and that folder's own list in the same rows.
    // The folders are the followers of @Drive, in their order, each with its own name and picture as the ledger gives them
    // (7:33 pm: no folder drawn behind it, no picture of this code's own)
    const nameOf = t => t.name || t.key, apps = r.tabs.filter(t => !['users', 'posts', 'files'].includes(t.key)), here = r.tabs.find(t => t.key === r.tab);
    // (14 December 2026, 3:35 am: the name across the whole box, never cut; under it the folder's icon, then how many it holds)
    const folder = t => '<a class="drvfold" href="' + urlOf('drive') + '?tab=' + encodeURIComponent(t.key) + '"><b class="drvfn">' + esc(nameOf(t)) + '</b><span class="drvfc"><span class="drvfi">' + coverIcon(t.cover, 'file') + '</span><small class="dim">' + n(t.n) + '</small></span></a>';
    return appHead('Drive', '<b class="hnum">' + n(r.total) + '</b>')
      + (here ? '<nav class="drvpath" aria-label="' + esc(W('Drive')) + '"><a href="' + urlOf('drive') + '">' + icon('arrow-left') + '<span>' + esc(W('Drive')) + '</span></a><span class="dim">/</span><b>' + esc(nameOf(here)) + '</b><span class="dim">' + n(here.n) + '</span></nav>'
        : '<nav class="drvfolds" aria-label="' + Hx('SayFolders', "Folders") + '">' + r.tabs.map(folder).join('') + '</nav>')
      // one line (3:35 am): a post's hashtag, then the kind of file to open it as, chosen from a menu, or files to upload
      + '<form class="drvnew" id="drvnew" autocomplete="off"><label for="drvtag">' + Hx('SayOpenAPostAs', "Open a post as") + '</label><input class="field" id="drvtag" placeholder="' + Hx('SayHashtag003z', "#hashtag") + '" aria-label="' + Hx('SayTheHashtagOfAPost', "The hashtag of a post") + '" maxlength="60">'
      + '<select class="field" id="drvas" data-drvas aria-label="' + Hx('SayTheKindOfFileToOpenItAs', "The kind of file to open it as") + '"><option value="" selected disabled>' + Hx('SayChooseAType', "Choose a type") + '</option>' + apps.map(t => '<option value="' + esc(t.handle) + '">' + esc(t.name) + '</option>').join('') + '</select>'
      + '<span class="drvup"><input type="file" id="drvfile" accept="image/*,video/*,audio/*" multiple hidden><button type="button" class="btn small" data-drvup>' + icon('upload') + ' ' + Hx('SayUploadFiles', "Upload files") + '</button></span></form><p class="dim drvsay" id="drvsay" role="status"></p>'
      + (here || !r.rows.length ? '' : '<h2 class="sec"><span>' + Hx('SayNewest', "Newest") + '</span></h2>')
      + (r.tab === 'credentials' ? (vault && vault.rows ? vaultBody(vault) : empty(Tx('SayTheVaultIsClosed', "The vault is closed"), (vault && vault.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."))) : r.rows.length ? '<ul class="drvlist" id="drvlist">' + r.rows.map(drvRow).join('') + '</ul>' + (r.more ? '<p class="lvmore"><button type="button" class="btn small line" data-drvmore="' + esc(r.more) + '">' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
        : empty(Tx('SayNothingHereYet', "Nothing here yet"), r.tab === 'files' ? Tx('SayAPhotoAVideoOrAVoiceNoteYouSendShowsHereAndT093z', "A photo, a video or a voice note you send shows here, and the file of what you bring in from another AI service with My Data.") : r.tab === 'forms' ? Tx('SayAPostThatReferencesStartIsAFormWriteOneOrOpe4jwy', "A post that references @Start is a form. Write one, or open one, and it is kept here.") : r.tab === 'users' ? Tx('SayAUserYouMakeShowsHere6ufj', "A user you make shows here.") : r.tab === 'posts' ? Tx('SayAPostYouWriteShowsHere8n88', "A post you write shows here.") : Tx('SayOpenAPostAsASheetADocumentOrAPresentationAnd4tk3', "Open a post as a sheet, a document or a presentation and it is kept here. So is every file you send.")));
  };
  // a post opened as a kind of file: its hashtag typed, then the kind chosen (or chosen first, then Enter in the hashtag)
  const drvOpen = () => { const tag = ($('drvtag').value || '').trim().replace(/^#/, ''), as = $('drvas'), by = as && as.value, say = $('drvsay');
    if (!/^[A-Za-z0-9]{1,55}$/.test(tag)) { if (say) say.textContent = Tx('SayTypeTheHashtagOfAPostFirst0wox', "Type the hashtag of a post first."); $('drvtag').focus(); return; }
    if (!by) { if (say) say.textContent = Tx('SayChooseWhatToOpenItAs299d', "Choose what to open it as."); as.focus(); return; }
    go('/' + by.toLowerCase() + '/' + tag); };
  document.addEventListener('submit', e => { if (e.target.id !== 'drvnew') return; e.preventDefault(); drvOpen(); });
  document.addEventListener('change', e => { if (e.target.id === 'drvas') drvOpen(); });
  document.addEventListener('click', async e => {
    const x = e.target.closest('[data-drvx]');
    if (x) { if (!(await sure(Tx('SayTakeThisOutOfYourDrive1dtv', "Take this out of your Drive?"), Tx('SayTakeItOut', "Take it out"), Tx('SayThePostIsNotChangedOpenItThisWayAgainAndItIs3qzz', "The post is not changed. Open it this way again and it is kept again.")))) return;
      const r = await post('/api/drive/remove', { id: x.dataset.drvx }).catch(() => null); if (r && r.ok) render(); return; }
    const m = e.target.closest('[data-drvmore]');
    if (m) { m.disabled = true; const r = await get('/api/drive?n=40&before=' + encodeURIComponent(m.dataset.drvmore) + (drv.tab ? '&tab=' + encodeURIComponent(drv.tab) : '')).catch(() => null);
      if (!r || !r.rows) { m.disabled = false; return; }
      $('drvlist').insertAdjacentHTML('beforeend', r.rows.map(drvRow).join('')); if (r.more) { m.dataset.drvmore = r.more; m.disabled = false; } else m.parentNode.remove(); return; }
    if (e.target.closest('[data-drvup]')) { const f = $('drvfile'); if (f) f.click(); } });
  document.addEventListener('change', async e => { if (e.target.id !== 'drvfile') return;
    const files = [...e.target.files], say = $('drvsay'); let sent = 0, bad = '';
    for (const f of files) { if (say) say.textContent = Tx('SaySendingOf4q4y', "Sending {} of {}…", sent + 1, files.length);
      const r = await sendFile(/^image\//.test(f.type) ? await smaller(f) : f, () => {}); if (r && r.ok) sent++; else bad = (r && r.error) || bad; }
    if (bad && say) { say.textContent = bad; setTimeout(render, 2500); } else render(); });

