  /* Knowledge Sources (apps/7694820.js; Shervin chose it on 15 December 2026 and greenlit it on 16 December): a file or a
     web page as a knowledge document in parts. A file is read here, in the member's own browser (apps/7694820.browser.js,
     sent by itself as /knowledge.js, with My Data's reader beside it): only its words are sent. A web address is read by
     the server. Either way what was read is shown first, with its name to change and who may read it to choose, and
     nothing is written until its member says so. Everything the page shows is drawn from `ks`, since the page is
     drawn again each time the ledger moves. */
  const ks = { data: null, pre: null, busy: '', said: '' };
  let ksWait = null;
  const ksLib = () => window.MenchKnowledge ? Promise.resolve(window.MenchKnowledge) : ksWait || (ksWait = new Promise(done => {
    const s = document.createElement('script'), v = ((document.querySelector('script[src^="/app.js"]') || {}).src || '').split('?')[1] || '';
    s.src = '/knowledge.js' + (v ? '?' + v : ''); s.onload = () => done(window.MenchKnowledge || null); s.onerror = () => { ksWait = null; s.remove(); done(null); };
    document.head.appendChild(s); }));
  // why a file was not read, in words
  const ksWhy = (why, d) => why === 'large' ? Tx('SayThatFileIsLargerThanMB1jg7', "That file is larger than {} MB", Math.round(d.most.file / 1048576))
    : why === 'locked' ? Tx('SayThatPDFIsLockedWithAPasswordSaveACopyWithout4s55', "That PDF is locked with a password. Save a copy without one, and add that")
    : why === 'scan' ? Tx('SayNoWordsCouldBeReadFromThatPDFAScanHoldsPictu6lj1', "No words could be read from that PDF. A scan holds pictures of its pages and no words, and this reads words only")
    : why === 'none' ? Tx('SayNoPageWasFoundInThatPDF86jv', "No page was found in that PDF")
    : why === 'olddoc' ? Tx('SayThatIsAnOlderWordFileDocSaveItAsDocxOrAsAPDF7y1a', "That is an older Word file (.doc). Save it as .docx or as a PDF, and add that")
    : why === 'office' ? Tx('SayASpreadsheetOrAPresentationIsNotReadYetSaveI37x2', "A spreadsheet or a presentation is not read yet. Save it as a PDF, and add that")
    : why === 'empty' ? Tx('SayThatFileHoldsNoWords', "That file holds no words")
    : Tx('SayThatIsNotAKindOfFileThisReadsAPDFAWordFileDo4u72', "That is not a kind of file this reads: a PDF, a Word file (.docx), a text file or a page of HTML");
  function ksPre(p, d) {
    const tokens = Math.ceil(p.chars / 4);
    return '<form class="agnew kspre" data-ksadd novalidate><h2 class="sec"><span>' + (p.url ? Hx('SayReadFromThePage', "Read from the page") : Hx('SayReadFromTheFile', "Read from the file")) + '</span></h2>'
      + '<p class="dim ksfrom">' + icon(p.url ? 'globe' : 'file-lines') + ' <span>' + esc(p.url || p.name) + '</span></p>'
      + fl('kstitle', Tx('SayName', "Name"), '<input class="field" id="kstitle" name="title" maxlength="120" autocomplete="off" value="' + esc(p.title) + '">')
      + '<p class="ksn"><b>' + (p.parts.length === 1 ? Hx('Say1Part9nqs', "1 part") : Hx('SayParts5fqj', "{} parts", n(p.parts.length))) + '</b> <span class="dim">' + Hx('SayCharactersAboutTokensWhenAllOfItIsTold2jxq', "{} characters, about {} tokens when all of it is told", n(p.chars), n(tokens)) + (p.pages ? ', ' + (p.pages === 1 ? Hx('Say1Page5ro1', "1 page") : Hx('SayPages1zxe', "{} pages", n(p.pages))) : '') + '</span></p>'
      + (p.over ? '<p class="err">' + Hx('SayItIsLongerThanADocumentHoldsTheFirstPartsAre0knp', "It is longer than a document holds: the first {} parts are kept, and {} more are left out. Split the file to keep all of it.", n(d.most.parts), n(p.over)) + '</p>' : '')
      + '<blockquote class="kssample">' + esc(p.sample) + (p.chars > p.sample.length ? ' …' : '') + '</blockquote>'
      + fl('ksalone', Tx('SayWhoCanReadIt', "Who can read it"), '<select class="field" id="ksalone" name="alone"><option value="1"' + (p.alone ? ' selected' : '') + '>' + Hx('SayOnlyYou', "Only you") + '</option><option value="0"' + (p.alone ? '' : ' selected') + '>' + Hx('SayEveryone', "Everyone") + '</option></select>',
        Hx('SayOnlyYouYourAIsAreToldItForPostsOnlyYouCanRea7j6t', "Only you: your AIs are told it for posts only you can read, so its words never reach an answer others read. Everyone: it is told for any post of yours, and anyone can open the document."))
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-kscancel>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SayAddToMyKnowledge', "Add to my knowledge") + '</button></div></form>';
  }
  function ksRow(x) {
    const from = x.source ? (x.source.kind === 'web' ? icon('globe') : icon('file-lines')) + ' <span>' + esc(x.source.name) + '</span>' : icon('pen') + ' <span>' + Hx('SayWrittenOnMench6jq2', "Written on Mench") + '</span>';
    return '<article class="agc ksd" data-ksdoc="' + esc(x.post) + '"><div class="agh"><span class="agi">' + icon(x.alone ? 'lock' : 'book-open') + '</span><div class="agn"><a class="u" href="/' + esc(x.post) + '"><b>' + esc(x.title || x.post) + '</b></a>'
      + '<p class="dim ksfrom">' + from + '</p></div></div>'
      + '<div class="agr aga"><span class="dim">' + (x.parts === 1 ? Hx('Say1Part9nqs', "1 part") : Hx('SayParts5fqj', "{} parts", n(x.parts))) + ' · ' + Hx('SayAboutTokens8r9c', "about {} tokens", n(x.tokens)) + ' · ' + (x.alone ? Hx('SayOnlyYou', "Only you") : Hx('SayEveryone', "Everyone")) + '</span><span>'
      + (x.source && x.source.kind === 'web' ? '<button type="button" class="btn small line" data-ksrefresh="' + esc(x.post) + '">' + icon('rotate') + ' ' + Hx('SayReadAgain', "Read again") + '</button> ' : '')
      + (x.source ? '<button type="button" class="btn small line" data-ksremove="' + esc(x.post) + '">' + icon('trash') + ' ' + Hx('SayRemove', "Remove") + '</button>' : '') + '</span></div></article>';
  }
  function ksHtml(d) {
    const busy = ks.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ks.busy) + '</p>' : '', over = d.docs.length > d.most.read.docs;
    return appHead('KnowledgeSources') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + (ks.pre ? ksPre(ks.pre, d) : '<div class="agnew ksnew"><h2 class="sec"><span>' + Hx('SayAddADocument', "Add a document") + '</span></h2>'
        + '<div class="ksadd"><label class="btn line ksfile">' + icon('file-arrow-up') + ' ' + Hx('SayChooseAFile', "Choose a file") + '<input type="file" id="ksfile" hidden accept=".pdf,.docx,.txt,.md,.markdown,.csv,.tsv,.json,.html,.htm,.log,text/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label>'
        + '<form class="ksurl" data-ksurl novalidate><input class="field" name="url" inputmode="url" autocomplete="off" maxlength="' + d.most.address + '" placeholder="' + Hx('SayHttps6g0c', "https://") + '" aria-label="' + Hx('SayAWebAddress', "A web address") + '"><button class="btn line">' + Hx('SayReadThePage', "Read the page") + '</button></form></div>'
        + (ks.said ? '<p class="err" role="alert">' + esc(ks.said) + '</p>' : '') + busy
        + '<p class="hint">' + Hx('SayAPDFAWordFileDocxATextFileOrAWebPageAFileIsR45j2', "A PDF, a Word file (.docx), a text file or a web page. A file is read here, in your browser: only its words are sent. You see what was read before anything is kept. No AI is asked, so adding one costs nothing.") + '</p></div>')
      + '<h2 class="sec"><span>' + Hx('SayYourDocuments', "Your documents") + '</span></h2>'
      + (d.docs.length ? d.docs.map(ksRow).join('') : empty(Tx('SayYouKeepNoDocumentAsKnowledgeYet', "You keep no document as knowledge yet"), Tx('SayAddAFileOrAWebPageAboveYourAIsAreThenToldThe7f9n', "Add a file or a web page above. Your AIs are then told the parts that bear on the post they answer.")))
      + (over ? '<p class="hint">' + Hx('SayYourAIsReadYourNewestDocumentsAndPartsOfThem8d3g', "Your AIs read your {} newest documents, and {} parts of them at the most. {} switches one off.", n(d.most.read.docs), n(d.most.read.parts), '<a class="u" href="' + urlOf('contexthub') + '">' + esc(W('ContextHub')) + '</a>') + '</p>'
        : d.docs.length ? '<p class="hint">' + Hx('SayShowsWhenEachWasLastToldAndWhatItCostAndSwit15m7', "{} shows when each was last told and what it cost, and switches one off.", '<a class="u" href="' + urlOf('contexthub') + '">' + esc(W('ContextHub')) + '</a>') + '</p>' : '')
      + '<p class="hint">' + Hx('SayNotBuiltYetAGoogleDriveFolderOrAGitHubReposi7c8h', "Not built yet: a Google Drive folder or a GitHub repository as a source that stays current by itself. A scan, a spreadsheet and a presentation are not read.") + '</p></div>';
  }
  views.knowledgesources = async () => {
    if (!ME) return signInFirst();
    document.title = W('KnowledgeSources') + ' | ' + SITE.name;
    const r = await get('/api/knowledgesources').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('KnowledgeSources') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    ks.data = r;
    return ksHtml(r);
  };
  const ksAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const ksSend = async body => { const r = await post('/api/knowledgesources', body).catch(() => null); if (!r || (!r.ok && !r.ask)) return { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; return r; };
  // a file chosen: read here, cut into parts, and shown before anything is sent
  document.addEventListener('change', async e => {
    const inp = e.target && e.target.id === 'ksfile' ? e.target : null, file = inp && inp.files && inp.files[0]; if (!file || !ks.data || ks.busy) return;
    ks.said = ''; ks.busy = Tx('SayReading9m0g', "Reading {}", file.name); await ksAgain();
    let got = null;
    try { const [lib, K] = await Promise.all([mdLib(), ksLib()]); if (!lib || !K) throw new Error('lib'); const r = await K.read(file, lib);
      if (r.why) ks.said = ksWhy(r.why, ks.data);
      else { const cut = K.partsOf(r.text, lib); got = { name: file.name, title: r.title || file.name, parts: cut.parts, over: cut.over, pages: r.pages || 0, chars: cut.parts.reduce((t, p) => t + p.length, 0), sample: cut.parts[0].slice(0, 400), alone: true }; } }
    catch (err) { ks.said = err && err.code === 'inflate' ? Tx('SayThisBrowserCannotUnpackThatFileTryANewerBrow83ke', "This browser cannot unpack that file. Try a newer browser") : Tx('SayThatFileCouldNotBeRead', "That file could not be read"); }
    ks.busy = ''; ks.pre = got; return ksAgain();
  });
  document.addEventListener('click', async e => {
    const cancel = e.target.closest('[data-kscancel]'), again = e.target.closest('[data-ksrefresh]'), rm = e.target.closest('[data-ksremove]');
    if (!ks.data || !(cancel || again || rm)) return;
    e.preventDefault();
    if (cancel) { ks.pre = null; ks.said = ''; return ksAgain(); }
    const btn = again || rm; if (btn.disabled) return; btn.disabled = true;
    if (again) { const r = await ksSend({ do: 'refresh', post: again.dataset.ksrefresh });
      toast(!r.ok ? r.error : r.same ? Tx('SayThePageSaysWhatItSaidNothingWasChanged9ogj', "The page says what it said: nothing was changed") : Tx('SayReadAgainPartsChangedAddedRemoved34oq', "Read again: {} parts changed, {} added, {} removed", n(r.changed), n(r.added), n(r.removed)));
      return ksAgain(); }
    const first = await ksSend({ do: 'remove', post: rm.dataset.ksremove });
    if (!first.ok && !first.ask) { toast(first.error); return ksAgain(); }
    if (first.ask && !(await sure(first.ask, Tx('SayRemove', "Remove")))) { btn.disabled = false; return; }
    const r = first.ask ? await ksSend({ do: 'remove', post: rm.dataset.ksremove, confirmed: true }) : first;
    toast(r.ok ? Tx('SayTheDocumentIsRemoved', "The document is removed") : r.error); return ksAgain();
  });
  document.addEventListener('submit', async e => {
    const url = e.target.matches && e.target.matches('form[data-ksurl]') ? e.target : null, add = e.target.matches && e.target.matches('form[data-ksadd]') ? e.target : null;
    if (!url && !add) return;
    e.preventDefault(); if (!ks.data || ks.busy) return;
    if (url) {
      const typed = url.elements.url.value.trim(); if (!typed) return url.elements.url.focus();
      ks.said = ''; ks.busy = Tx('SayReadingThePage', "Reading the page"); await ksAgain();
      const r = await ksSend({ do: 'read', url: typed }); ks.busy = '';
      if (!r.ok) ks.said = r.error; else ks.pre = { url: r.url, title: r.title, parts: r.parts, over: r.over, pages: 0, chars: r.chars, sample: r.sample, alone: true };
      return ksAgain();
    }
    const p = ks.pre, msg = add.querySelector('[data-msg]'), btn = add.querySelector('button.btn:not(.line)'); if (!p || btn.disabled) return;
    p.title = add.elements.title.value.trim(); p.alone = add.elements.alone.value === '1';
    if (!p.title) { msg.textContent = Tx('SayGiveTheDocumentAName', "Give the document a name"); return add.elements.title.focus(); }
    btn.disabled = true; msg.textContent = '';
    const r = await ksSend({ do: 'add', title: p.title, parts: p.parts, alone: p.alone, ...(p.url ? { url: p.url } : { file: { name: p.name } }) });
    if (!r.ok) { btn.disabled = false; msg.textContent = r.error; return; }
    ks.pre = null; toast(r.parts === 1 ? Tx('SayAddedToYourKnowledge1Part188l', "Added to your knowledge: 1 part") : Tx('SayAddedToYourKnowledgeParts13pi', "Added to your knowledge: {} parts", n(r.parts))); return ksAgain();
  });
