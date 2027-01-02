  /* Knowledge (apps/7694820.js): a file, a web page, a repository or a folder of a Drive as knowledge in parts. A file is read here, in
     the member's own browser (apps/7694820.browser.js, sent by itself, with My Data's reader beside it):
     only its words are sent. A web address is read by the server. Either way what was read is shown first, with its name
     to change and who may read it to choose, and nothing is written until its member says so. Everything the page shows
     is drawn from `ks`, since the page is drawn again each time Mench moves. */
  const ks = { data: null, pre: null, busy: '', said: '' };
  const ksLib = () => come('7694820.browser').then(() => window.MenchKnowledge, () => null);
  // The words of a file, read here, for another app that makes something of them (late): { text, title }, or { why, says } where it was not read. most: how large it may be, in bytes
  async function ksText(file, most) { const [lib, K] = await Promise.all([late('mdLib'), ksLib()]); if (!lib || !K) throw new Error('lib'); const r = await K.read(file, lib); return r.why ? { why: r.why, says: ksWhy(r.why, { most: { file: most } }) } : { text: r.text, title: r.title || file.name }; }
  // why a file was not read, in words
  const ksWhy = (why, d) => why === 'large' ? Tx('SayThatFileIsLargerThanMB1jg7', "That file is larger than {} MB", Math.round(d.most.file / 1048576))
    : why === 'locked' ? Tx('SayThatPDFIsLockedWithAPasswordSaveACopyWithout4s55', "That PDF is locked with a password. Save a copy without one, and add that")
    : why === 'scan' ? Tx('SayNoWordsCouldBeReadFromThatPDFAScanHoldsPictu6lj1', "No words could be read from that PDF. A scan holds pictures of its pages and no words, and this reads words only")
    : why === 'none' ? Tx('SayNoPageWasFoundInThatPDF86jv', "No page was found in that PDF")
    : why === 'olddoc' ? Tx('SayThatIsAnOlderFileOfWordExcelOrPowerPointSave5hcd', "That is an older file of Word, Excel or PowerPoint. Save it as .docx, .xlsx, .pptx or as a PDF, and add that")
    : why === 'empty' ? Tx('SayThatFileHoldsNoWords', "That file holds no words")
    : Tx('SayThatIsNotAKindOfFileThisReadsAPDFAFileOfWord519w', "That is not a kind of file this reads: a PDF, a file of Word, Excel or PowerPoint, a text file or a page of HTML");
  // who may read it: only its member, everyone, or a space of theirs
  const ksWho = (p, d) => fl('kswho', W('WhoCanReadIt'), '<select class="field" id="kswho" name="who">' + menuOpts('WhoCanReadIt', p.who || '1') + (d.spaces.length ? '<optgroup label="' + esc(W('Workspaces')) + '">' + d.spaces.map(t => '<option value="' + esc(t.handle) + '"' + (p.who === t.handle ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</optgroup>' : '') + '</select>',
    Hx('SayAnAIModelIsToldItOnlyWhereEverybodyWhoWillRe293f', "{An AI model} is told it only where everybody who will read the answer may read it too."));
  // a repository or a folder, before anything of it is kept: which of its folders, and who may read it
  function ksRepo(p, d) {
    const said = f => (f.under === '' ? Tx('SayEveryDocument', "Every document") : f.under === './' ? Tx('SayThoseAtItsTop', "Those at its top") : f.under) + ' (' + n(f.n) + ')' + (f.size ? ', ' + Tx('SayAboutTokens8r9c', "about {} tokens", n(Math.ceil(f.size / 4))) : '');
    return '<form class="agnew kspre" data-ksfollow novalidate><h2 class="sec"><span>' + esc(p.name) + '</span></h2>'
      + fl('ksunder', Tx('SayWhatToKeep', "What to keep"), '<select class="field" id="ksunder" name="under">' + p.folders.map(f => '<option value="' + esc(f.under) + '"' + (f.under === p.under ? ' selected' : '') + '>' + esc(said(f)) + '</option>').join('') + '</select>',
        (p.whole ? Hx('SayWhatIsWrittenInItDocumentsSheetsAndPresentat4tac', "What is written in it: {documents}, {sheets} and {presentations}, PDFs, files of Word, Excel and PowerPoint, texts. No scan, picture or video.") : Hx('SayItsTextFilesREADMEFilesAndDocumentationNotIt7wi4', "Its text files: README files and documentation, not its code.")) + ' ' + Hx('SayOfWhatDoesNotFitAnAnswerIsToldThePartsThatSh1s9z', "Of what does not fit, an answer is told the parts that share words with what is asked."))
      + (p.cut && p.whole ? '<p class="hint">' + Hx('SayItHoldsMoreFoldersThanAreLookedInSoNotEveryD859m', "It holds more folders than are looked in, so not every document is counted here. Connect the folder you need by its own address.") + '</p>' : '')
      + ctxAbout(d.abouts, p.about) + ksWho(p, d) + (p.open ? '' : '<p class="hint">' + icon('lock') + ' ' + Hx('SayItIsPrivateAtWhoeverMayReadItHereReadsItsWor8wqu', "It is private at {}. Whoever may read it here reads its words.", esc(p.service)) + '</p>')
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-kscancel>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SayAddIt', "Add it") + '</button></div></form>';
  }
  function ksPre(p, d) {
    if (p.folders) return ksRepo(p, d);
    const tokens = Math.ceil(p.chars / 4);
    return '<form class="agnew kspre" data-ksadd novalidate><h2 class="sec"><span>' + (p.url ? Hx('SayReadFromThePage', "Read from the page") : Hx('SayReadFromTheFile', "Read from the file")) + '</span></h2>'
      + '<p class="dim ksfrom">' + icon(p.url ? 'globe' : 'file-lines') + ' <span>' + esc(p.url || p.name) + '</span></p>'
      + fl('kstitle', Tx('SayName', "Name"), '<input class="field" id="kstitle" name="title" maxlength="' + longest('CharactersInTheTitleOfADocument') + '" autocomplete="off" value="' + esc(p.title) + '">')
      + '<p class="ksn"><b>' + (p.parts.length === 1 ? Hx('Say1Part9nqs', "1 part") : Hx('SayParts5fqj', "{} parts", n(p.parts.length))) + '</b> <span class="dim">' + Hx('SayCharactersAboutTokensWhenAllOfItIsTold2jxq', "{} characters, about {} tokens when all of it is told", n(p.chars), n(tokens)) + (p.pages ? ', ' + (p.pages === 1 ? Hx('Say1Page5ro1', "1 page") : Hx('SayPages1zxe', "{} pages", n(p.pages))) : '') + '</span></p>'
      + (p.over ? '<p class="err">' + Hx('SayItIsLongerThanADocumentHoldsTheFirstPartsAre0knp', "It is longer than a document holds: the first {} parts are kept, and {} more are left out. Split the file to keep all of it.", n(d.most.parts), n(p.over)) + '</p>' : '')
      + '<blockquote class="kssample">' + esc(p.sample) + (p.chars > p.sample.length ? ' …' : '') + '</blockquote>'
      + ctxAbout(d.abouts, p.about) + ksWho(p, d)
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-kscancel>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SayAddIt', "Add it") + '</button></div></form>';
  }
  // how a repository stands: being read, in step, or why it is not
  const ksStep = s => s.reading ? icon('spinner') + ' <span role="status">' + (s.reading.of ? Hx('SayReadingOfDocuments46nm', "Reading: {} of {} documents", n(s.reading.n), n(s.reading.of)) : Hx('SayToBeReadWithinAMinute', "To be read within a minute")) + '</span>'
    : s.why ? icon('triangle-exclamation') + ' <span>' + esc(s.why) + '</span>'
    : icon('rotate') + ' <span>' + Hx('SayInStepByItselfItsDocumentsLastChanged8ttv', "In {step} by itself. Its documents last changed {}", '<time datetime="' + esc(new Date(s.changed).toISOString()) + '" title="' + esc(new Date(s.changed).toLocaleString()) + '">' + esc(agoWords(s.changed)) + '</time>') + '</span>';
  function ksRow(x) {
    const from = x.step ? ksStep(x.step) : x.source ? (x.source.kind === 'web' ? icon('globe') : icon('file-lines')) + ' <span>' + esc(x.source.name) + '</span>' : icon('pen') + ' <span>' + Hx('SayWrittenOnMench6jq2', "Written on {Mench}") + '</span>';
    return '<article class="agc ksd" data-ksdoc="' + esc(x.intent) + '"><div class="agh"><span class="agi">' + icon(x.alone || x.space ? 'lock' : 'book-open') + '</span><div class="agn"><a class="u" href="/' + esc(x.intent) + '"><b>' + esc(x.title || x.intent) + '</b></a>'
      + '<p class="dim ksfrom">' + from + '</p></div></div>'
      + '<div class="agr aga"><span class="dim">' + (x.step ? (x.files === 1 ? Hx('Say1Document1hci', "1 document") : Hx('SayDocuments93kl', "{} documents", n(x.files))) + ' · ' : '') + (x.parts === 1 ? Hx('Say1Part9nqs', "1 part") : Hx('SayParts5fqj', "{} parts", n(x.parts))) + ' · ' + Hx('SayAboutTokens8r9c', "about {} tokens", n(x.tokens)) + (x.told ? ' · ' + (x.told === 1 ? Hx('SayToldOnce5sdk', "told once") : Hx('SayToldTimes8mgz', "told {} times", n(x.told))) : '') + (x.about ? ' · ' + Hx('SayAbout4p3r', "about {}", '<a class="u" href="' + ctxAt('@' + x.about) + '">@' + esc(x.about) + '</a>') : '') + ' · ' + (x.alone ? esc(W('NewNoteJustMe')) : x.space ? esc(x.space) : Hx('SayEveryone', "Everyone")) + '</span><span>'
      + (x.step && !x.step.reading ? '<button type="button" class="btn small line" data-ksrefresh="' + esc(x.intent) + '">' + icon('rotate') + ' ' + Hx('SayLookNow', "Look now") + '</button> ' : '')
      + (x.source && x.source.kind === 'web' ? '<button type="button" class="btn small line" data-ksrefresh="' + esc(x.intent) + '">' + icon('rotate') + ' ' + Hx('SayReadAgain', "Read again") + '</button> ' : '')
      + (x.source ? '<button type="button" class="btn small line" data-ksremove="' + esc(x.intent) + '">' + icon('trash') + ' ' + Hx('SayRemove', "Remove") + '</button>' : '') + '</span></div></article>';
  }
  function ksHtml(d) {
    const busy = ks.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ks.busy) + '</p>' : '';
    return appHead('KnowledgeSources') + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + '<div class="ags">' + (ks.pre ? ksPre(ks.pre, d) : '<div class="agnew ksnew"><h2 class="sec"><span>' + Hx('SayAddADocument', "Add a document") + '</span></h2>'
        + '<div class="ksadd"><label class="btn line ksfile">' + icon('file-arrow-up') + ' ' + Hx('SayChooseAFile', "Choose a file") + '<input type="file" id="ksfile" hidden accept=".pdf,.docx,.xlsx,.pptx,.txt,.md,.markdown,.csv,.tsv,.json,.html,.htm,.log,text/*,application/pdf"></label>'
        + asForm('KnowledgeSources', { url: q => '<form class="ksurl" data-ksurl novalidate><input class="field" name="url" inputmode="url" autocomplete="off" maxlength="' + d.most.address + '" placeholder="' + Hx('SayHttps6g0c', "https://") + '" aria-label="' + esc(q.t) + '" title="' + esc(q.t) + '"><button class="btn line">' + Hx('SayReadThePage', "Read the page") + '</button></form>' })
        + (d.repositories.length ? '<select class="field ksrepo" id="ksrepo" aria-label="' + Hx('SayARepositoryOrAFolder', "{A repository} or a folder") + '"><option value="">' + Hx('SayFrom7kzy', "From {}", esc([...new Set(d.repositories.map(r => r.service))].join(', '))) + '</option>' + d.repositories.map(r => '<option value="' + esc(r.handle) + '">' + esc(r.name) + '</option>').join('') + '</select>' : '') + '</div>'
        + (ks.said ? '<p class="err" role="alert">' + esc(ks.said) + '</p>' : '') + busy
        + '<p class="hint">' + Hx('SayAPDFAFileOfWordExcelOrPowerPointATextFileOrA2rgq', "A PDF, a file of Word, Excel or PowerPoint, a text file or a web page. A file is read here, in your browser: only its words are sent. You see what was read before anything is kept. No {AI model} is asked, so adding one costs nothing.") + '</p></div>')
      + '<h2 class="sec"><span>' + Hx('SayYourDocuments', "Your documents") + '</span></h2>'
      + (d.docs.length ? d.docs.map(ksRow).join('') : empty(Tx('SayYouAddedNoDocumentYet', "You added no document yet"), Tx('SayAddAFileOrAWebPageAndSayWhatItIsAbout04v6', "Add a file or a web page, and say what it is about.")))
      + '<p class="hint">' + (d.repositories.length || !given('MayConnectApps') ? '' : Hx('SayConnectGitHubOrGoogleDriveInAndARepositoryOr3yor', "Connect {GitHub} or {Google Drive} in {}, and {a repository} or a folder can be kept here, in step by itself.", '<a class="u" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') + ' ') + Hx('SayAScanIsNotReadItHoldsPicturesOfPagesAndNoWor2k9t', "A scan is not read: it holds pictures of pages, and no words.") + '</p></div>';
  }
  views.knowledgesources = async () => {
    if (!ME) return signInFirst();
    document.title = W('KnowledgeSources') + ' | ' + SITE.name;
    const r = await get('/api/knowledgesources' + (ctxFrom() ? '?of=' + encodeURIComponent(ctxFrom()) : '')).catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('KnowledgeSources') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    ks.data = r;
    return ksHtml(r);
  };
  // a page that was read on the way through the form of it on Mench: shown here before anything of it is kept (apps/6016312.trees.js)
  const ksWalked = (body, r) => { ks.said = ''; ks.pre = { url: r.url, title: r.title, parts: r.parts, over: r.over, pages: 0, chars: r.chars, sample: r.sample, who: '1' }; go(urlOf('knowledgesources')); };
  const ksAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const ksSend = async body => { const r = await post('/api/knowledgesources', body).catch(() => null); if (!r || (!r.ok && !r.ask)) return { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; return r; };
  // a file chosen: read here, cut into parts, and shown before anything is sent. A repository: what it holds is asked, and shown
  document.addEventListener('change', async e => {
    const repo = e.target && e.target.id === 'ksrepo' && e.target.value ? e.target : null;
    if (repo && ks.data && !ks.busy) { const to = repo.value; ks.said = ''; ks.busy = Tx('SayReading9m0g', "Reading {}", repo.selectedOptions[0].textContent); await ksAgain();
      const r = await ksSend({ do: 'holds', repository: to }); ks.busy = ''; if (!r.ok) ks.said = r.error; else ks.pre = { repository: r.repository, name: r.name, open: r.open, whole: r.whole, cut: r.cut, service: r.service, folders: r.folders, under: '', who: '1' }; return ksAgain(); }
    const inp = e.target && e.target.id === 'ksfile' ? e.target : null, file = inp && inp.files && inp.files[0]; if (!file || !ks.data || ks.busy) return;
    ks.said = ''; ks.busy = Tx('SayReading9m0g', "Reading {}", file.name); await ksAgain();
    let got = null;
    try { const [lib, K] = await Promise.all([late('mdLib'), ksLib()]); if (!lib || !K) throw new Error('lib'); const r = await K.read(file, lib);
      if (r.why) ks.said = ksWhy(r.why, ks.data);
      else { const cut = K.partsOf(r.text, lib); got = { name: file.name, title: r.title || file.name, parts: cut.parts, over: cut.over, pages: r.pages || 0, chars: cut.parts.reduce((t, p) => t + p.length, 0), sample: cut.parts[0].slice(0, 400), who: '1' }; } }
    catch (err) { ks.said = err && err.code === 'inflate' ? Tx('SayThisBrowserCannotUnpackThatFileTryANewerBrow83ke', "This browser cannot unpack that file. Try a newer browser") : Tx('SayThatFileCouldNotBeRead', "That file could not be read"); }
    ks.busy = ''; ks.pre = got; return ksAgain();
  });
  document.addEventListener('click', async e => {
    const cancel = e.target.closest('[data-kscancel]'), again = e.target.closest('[data-ksrefresh]'), rm = e.target.closest('[data-ksremove]');
    if (!ks.data || !(cancel || again || rm)) return;
    e.preventDefault();
    if (cancel) { ks.pre = null; ks.said = ''; return ksAgain(); }
    const btn = again || rm; if (btn.disabled) return; btn.disabled = true;
    if (again) { const r = await ksSend({ do: 'refresh', intent: again.dataset.ksrefresh });
      toast(!r.ok ? r.error : r.looked ? Tx('SayItIsInStep', "It is in step") : r.same ? Tx('SayThePageSaysWhatItSaidNothingWasChanged9ogj', "The page says what it said: nothing was changed") : Tx('SayReadAgainPartsChangedAddedRemoved34oq', "Read again: {} parts changed, {} added, {} removed", n(r.changed), n(r.added), n(r.removed)));
      return ksAgain(); }
    const first = await ksSend({ do: 'remove', intent: rm.dataset.ksremove });
    if (!first.ok && !first.ask) { toast(first.error); return ksAgain(); }
    if (first.ask && !(await sure(first.ask, Tx('SayRemove', "Remove")))) { btn.disabled = false; return; }
    const r = first.ask ? await ksSend({ do: 'remove', intent: rm.dataset.ksremove, confirmed: true }) : first;
    toast(r.ok ? Tx('SayTheDocumentIsRemoved', "The document is removed") : r.error); return ksAgain();
  });
  document.addEventListener('submit', async e => {
    const repo = e.target.matches && e.target.matches('form[data-ksfollow]') ? e.target : null;
    if (repo) { e.preventDefault(); const p = ks.pre, btn = repo.querySelector('button.btn:not(.line)'); if (!p || btn.disabled) return;
      p.under = repo.elements.under.value; p.who = repo.elements.who.value; p.about = repo.elements.about.value; btn.disabled = true; repo.querySelector('[data-msg]').textContent = '';
      const r = await ksSend({ do: 'follow', repository: p.repository, under: p.under, who: p.who, about: p.about }); if (!r.ok) { btn.disabled = false; repo.querySelector('[data-msg]').textContent = r.error; return; }
      ks.pre = null; toast(Tx('SayAddedItsDocumentsAreBeingRead07iu', "Added. Its documents are being read")); return ksAgain(); }
    const url = e.target.matches && e.target.matches('form[data-ksurl]') ? e.target : null, add = e.target.matches && e.target.matches('form[data-ksadd]') ? e.target : null;
    if (!url && !add) return;
    e.preventDefault(); if (!ks.data || ks.busy) return;
    if (url) {
      const typed = url.elements.url.value.trim(); if (!typed) return url.elements.url.focus();
      ks.said = ''; ks.busy = Tx('SayReadingThePage', "Reading the page"); await ksAgain();
      const r = await ksSend({ do: 'read', url: typed }); ks.busy = '';
      if (!r.ok) ks.said = r.error; else ks.pre = { url: r.url, title: r.title, parts: r.parts, over: r.over, pages: 0, chars: r.chars, sample: r.sample, who: '1' };
      return ksAgain();
    }
    const p = ks.pre, msg = add.querySelector('[data-msg]'), btn = add.querySelector('button.btn:not(.line)'); if (!p || btn.disabled) return;
    p.title = add.elements.title.value.trim(); p.who = add.elements.who.value; p.about = add.elements.about.value;
    if (!p.title) { msg.textContent = Tx('SayGiveTheDocumentAName', "Give the document a name"); return add.elements.title.focus(); }
    btn.disabled = true; msg.textContent = '';
    const r = await ksSend({ do: 'add', title: p.title, parts: p.parts, who: p.who, about: p.about, ...(p.url ? { url: p.url } : { file: { name: p.name } }) });
    if (!r.ok) { btn.disabled = false; msg.textContent = r.error; return; }
    ks.pre = null; toast(r.parts === 1 ? Tx('SayAdded1Part748k', "Added: 1 part") : Tx('SayAddedParts7mzl', "Added: {} parts", n(r.parts))); return ksAgain();
  });
