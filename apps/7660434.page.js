  /* Agreements (Shervin, 12 December 2026, 4:13 pm): the posts of the member that ask for a signature, with every signature
     collected on each, and what the member signed themselves, read from the ledger (apps/7660434.js). A post that asks for a
     signature says so under its words: signed or not for its reader, and how many signed for who manages it. */
  const agrWhen = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
  const agrBar = p => { const a = p.agreement; if (!a) return '';
    const mine = urlOf('agreements') + '/' + encodeURIComponent(p.hashtag);
    return '<div class="agrbar">' + (a.complete ? '<a class="agrchip on done" href="' + mine + '">' + icon('check') + '<span>' + Hx('SayYourAgreementIsCompleteSignedAndGoneThroughT4tjc', "Your agreement is complete: signed and gone through to the end on {}", esc(agrWhen(a.complete))) + '</span></a>'
        : a.signed ? '<a class="agrchip on" href="' + mine + '">' + coverIcon('far fa-signature', 'check') + '<span>' + Hx('SayYouSignedThisOn162v', "You signed this on {}", esc(agrWhen(a.signed))) + '</span></a>'
        : '<span class="agrchip">' + coverIcon('far fa-signature', 'pen') + '<span>' + (ME ? Hx('SayThisPostAsksForYourSignature', "This post asks for your signature") : Hx('SayThisPostAsksForASignature', "This post asks for a signature")) + '</span></span>')
      + (a.manage ? '<a class="agrchip link" href="' + urlOf('agreements') + '"><span>' + Hx('SaySigned9f25', "{} signed", '<b>' + n(a.count || 0) + '</b>') + ' · ' + esc(W('Agreements')) + '</span></a>' : '') + '</div>'; };
  const agr = { tab: '', all: false };
  const agrOne = (tag, by) => urlOf('agreements') + '/' + encodeURIComponent(tag) + (by ? '?by=' + encodeURIComponent(by) : '');
  const agrState = (x, tag, by) => '<a class="agrstate' + (x.complete ? ' done' : '') + '" href="' + agrOne(tag, by) + '">' + (x.complete ? icon('check') + ' ' + Hx('SayComplete', "Complete") : Hx('SaySignedNotGoneThroughToTheEnd90t5', "Signed, not gone through to the end")) + '</a>';
  const agrFlag = x => x.before ? '<small class="agrold" title="' + Hx('SayTheWordsOfThePostWereChangedAfterThisSignatu6d9a', "The words of the post were changed after this signature") + '">' + icon('warning') + ' ' + Hx('SaySignedBeforeThePostLastChanged', "Signed before the post last changed") + '</small>' : '';
  const agrSig = (s, tag) => '<li class="agrline"><a class="agrwho" href="/@' + esc(s.by.handle) + '">' + avatar(s.by, 's') + '<span><b>' + esc(s.by.name) + '</b><small class="dim">@' + esc(s.by.handle) + '</small></span></a>'
    + '<span class="agrink">' + sigShow(s.name, s.drawn) + '<small class="dim">' + esc(s.name) + (s.drawn ? ' · ' + Hx('SayDrawn30je', "drawn") : ' · ' + Hx('SayWritten6ri1', "written")) + '</small></span>'
    + '<span class="agrat"><time class="dim" datetime="' + esc(s.at || '') + '">' + esc(agrWhen(s.at)) + '</time>' + agrState(s, tag, s.by.handle) + agrFlag(s) + '</span>'
    + '<button type="button" class="btn small line" data-agrx="' + esc(s.id) + '" data-agrwho="' + esc(s.by.name) + '" aria-label="' + Hx('SayTakeBackTheSignatureOf33g2', "Take back the signature of {}", esc(s.by.name)) + '">' + icon('times') + '</button></li>';
  const agrRow = x => x.signatures
    ? '<li class="agrpost"><div class="agrhead"><a href="/' + esc(x.hashtag) + '"><b>' + esc(x.title) + '</b></a><small class="dim">#' + esc(x.hashtag) + ' · ' + Hx('SaySigned9f25', "{} signed", n(x.signatures.length)) + '</small>'
      + '<a class="btn small line" href="/sheet/' + esc(x.hashtag) + '">' + esc(W('sheet')) + '</a></div>'
      + (x.signatures.length ? '<ul class="agrsigs">' + x.signatures.map(s => agrSig(s, x.hashtag)).join('') + '</ul>' : '<p class="dim agrnone">' + Hx('SayNobodySignedThisYetSendItsLinkToWhoShouldSig7ieh', "Nobody signed this yet. Send its link to who should sign: they press Sign on the post.") + '</p>') + '</li>'
    : '<li class="agrpost mine"><div class="agrhead"><a href="/' + esc(x.hashtag) + '"><b>' + esc(x.title) + '</b></a><small class="dim">#' + esc(x.hashtag) + ' · ' + Hx('SayBy0l3o', "by {}", esc(x.author.name)) + '</small></div>'
      + '<ul class="agrsigs"><li class="agrline"><span class="agrink">' + sigShow(x.name, x.drawn) + '<small class="dim">' + esc(x.name) + (x.drawn ? ' · ' + Hx('SayDrawn30je', "drawn") : ' · ' + Hx('SayWritten6ri1', "written")) + '</small></span>'
      + '<span class="agrat"><time class="dim" datetime="' + esc(x.at || '') + '">' + esc(agrWhen(x.at)) + '</time>' + agrState(x, x.hashtag) + agrFlag(x) + '</span>'
      + '<button type="button" class="btn small line" data-agrx="' + esc(x.id) + '" data-agrown="1">' + Hx('SayTakeItBack', "Take it back") + '</button></li></ul></li>';
  const agrUrl = (tab, all, before) => '/api/agreements?n=20' + (tab ? '&tab=' + encodeURIComponent(tab) : '') + (all ? '&all=1' : '') + (before ? '&before=' + encodeURIComponent(before) : '');
  // One agreement, whole: the post that asks for the signature and the tree after it, as its signer went through it.
  const agrStep = (x, i) => { const body = rich(x.text, x.known, x.files, true);
    const ans = (x.sign ? '<div class="agrsigned">' + sigShow(x.sign.name, x.sign.drawn) + '<small class="dim">' + esc(x.sign.name) + (x.sign.drawn ? ' · ' + Hx('SayDrawn30je', "drawn") : ' · ' + Hx('SayWritten6ri1', "written")) + '</small></div>' : '')
      + ((x.picks && x.picks.length ? '<p class="agrans">' + icon('check') + '<span>' + x.picks.map(esc).join(', ') + '</span></p>' : '')
        + (x.value ? '<p class="agrans">' + icon('pen') + '<span>' + esc(x.value) + '</span></p>' : '')
        + (x.values || []).map(v => '<p class="agrans">' + icon('pen') + '<span>' + esc(v) + '</span></p>').join('')
        + (x.file ? '<p class="agrans">' + icon('image') + '<a href="/@' + esc(x.file) + '">@' + esc(x.file) + '</a></p>' : '')
        + (x.skipped ? '<p class="agrans dim">' + Hx('SayPassedWithoutAnAnswer', "Passed without an answer") + '</p>' : ''));
    return '<section class="agrstep"><h2><span class="agrno">' + (i + 1) + '</span><a href="/' + esc(x.hashtag) + '">' + esc(x.title || '#' + x.hashtag) + '</a></h2><div class="text">' + body.html + '</div>' + mediaOf(x, body.media) + ans + '</section>'; };
  const agreementView = async tag => {
    const by = new URLSearchParams(location.search).get('by') || '';
    const r = await get('/api/agreements/' + encodeURIComponent(tag) + (by ? '?by=' + encodeURIComponent(by) : '')).catch(() => null);
    const back = '<p class="agrback"><a href="' + urlOf('agreements') + '">' + icon('chevron-left') + ' ' + esc(W('Agreements')) + '</a></p>';
    if (!r) return appHead('Agreements') + back + empty(Tx('SayThatPostAsksForNoSignature', "That post asks for no signature"), Tx('SayAnAgreementStartsAtAPostThatReferencesTheAgr2qbg', "An agreement starts at a post that references the Agreement Sign form."));
    if (r.locked) return appHead('Agreements') + back + empty(Tx('SayThatAgreementIsNotYoursToRead', "That agreement is not yours to read"), Tx('SayAnAgreementIsReadByWhoSignedItAndByTheAuthor2s0i', "An agreement is read by who signed it, and by the author of its post and its administrators."));
    document.title = r.title + ' | ' + W('Agreements') + ' | ' + SITE.name;
    const who = r.signers && r.signers.length ? '<nav class="drvtabs" aria-label="' + Hx('SayWhoSigned', "Who signed") + '">' + r.signers.map(s => '<a class="drvtab' + (r.by && r.by.handle === s.handle ? ' on' : '') + '" href="' + agrOne(r.hashtag, s.handle) + '"><span>' + esc(s.name) + '</span>' + (s.complete ? icon('check') : '') + '</a>').join('') + '</nav>' : '';
    if (!r.signed) return appHead('Agreements') + back + '<article class="agrdoc"><h1><a href="/' + esc(r.hashtag) + '">' + esc(r.title) + '</a></h1>' + who
      + '<p class="agrstand">' + (r.manage ? Hx('SayNobodySignedThisYetSendItsLinkToWhoShouldSig7ieh', "Nobody signed this yet. Send its link to who should sign: they press Sign on the post.") : Hx('SayYouHaveNotSignedThis71cc', "You have not signed this.")) + ' <button type="button" class="btn small" data-focus="' + esc(r.hashtag) + '">' + Hx('SaySign', "Sign") + '</button></p></article>';
    const name = esc(r.by.name), stand = r.complete && r.whole !== false
      ? '<p class="agrstand done">' + icon('check') + '<span>' + Hx('SayCompleteSignedItAndWentThroughAllOfItToTheEn0zlr', "Complete. {} signed it and went through all of it, {} to the end, on {}.", '<b>' + name + '</b>', r.steps.length === 1 ? Hx('Say1Post8i4v', "1 post") : Hx('SayPosts47n1', "{} posts", n(r.steps.length)), esc(agrWhen(r.complete))) + '</span></p>'
      : '<p class="agrstand">' + icon('clock') + '<span>' + Hx('SayNotCompleteYetSignedItOnAndHasGoneThroughOfI5srv', "Not complete yet. {} signed it on {} and has gone through {} of it. It is complete once all of it is gone through to the end.", '<b>' + name + '</b>', esc(agrWhen(r.signature.at)), r.steps.length === 1 ? Hx('Say1Post8i4v', "1 post") : Hx('SayPosts47n1', "{} posts", n(r.steps.length)))
        + '</span>' + (r.mine ? ' <button type="button" class="btn small" data-focus="' + esc(r.hashtag) + '">' + Hx('SayGoOn', "Go on") + '</button>' : '') + '</p>';
    return appHead('Agreements') + back + who + '<article class="agrdoc" id="agrdoc"><header><h1><a href="/' + esc(r.hashtag) + '">' + esc(r.title) + '</a></h1>'
      + '<button type="button" class="btn small line" data-agrprint>' + icon('print') + ' ' + Hx('SayPrint', "Print") + '</button></header>' + stand
      + (r.before ? '<p class="agrstand old">' + icon('warning') + '<span>' + Hx('SayTheWordsOfTheFirstPostWereChangedAfterThisSi0vqz', "The words of the first post were changed after this signature.") + '</span></p>' : '')
      + r.steps.map(agrStep).join('')
      + '<footer class="agrfoot"><div>' + sigShow(r.signature.name, r.signature.drawn) + '</div><p><b>' + esc(r.signature.name) + '</b> · <a href="/@' + esc(r.by.handle) + '">@' + esc(r.by.handle) + '</a><br><span class="dim">' + Hx('SaySignedOn6mls', "Signed on {}", esc(agrWhen(r.signature.at))) + (r.complete && r.whole !== false ? ' · ' + Hx('SayCompleteOn5wro', "complete on {}", esc(agrWhen(r.complete))) : '') + '</span></p></footer></article>';
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-agrprint]')) window.print(); });
  const agreementsView = async tag => {
    if (!ME) return signInFirst();
    if (tag) return agreementView(tag);
    document.title = W('Agreements') + ' | ' + SITE.name;
    const qs = new URLSearchParams(location.search), want = qs.get('tab') || '', all = qs.get('all') === '1';
    const r = await get(agrUrl(want, all));
    if (!r || !r.rows) return appHead('Agreements') + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    agr.tab = r.tab; agr.all = !!r.all;
    const tabOf = (key, label, n0) => '<a class="drvtab' + (r.tab === key && !r.all ? ' on' : '') + '" href="' + urlOf('agreements') + (key === 'signed' ? '?tab=signed' : '') + '"' + (r.tab === key && !r.all ? ' aria-current="page"' : '') + '><span>' + esc(label) + '</span><b>' + n(n0) + '</b></a>';
    const count = k => (r.tabs.find(t => t.key === k) || { n: 0 }).n, form = W('AgreementSign');
    return appHead('Agreements', '<b class="hnum">' + n(count('collected')) + '</b>')
      + '<nav class="drvtabs" aria-label="' + esc(W('Agreements')) + '">' + tabOf('collected', Tx('SayCollectedByYou', "Collected by you"), count('collected')) + tabOf('signed', Tx('SaySignedByYou', "Signed by you"), count('signed'))
      + (r.admin ? '<a class="drvtab' + (r.all ? ' on' : '') + '" href="' + urlOf('agreements') + '?all=1"' + (r.all ? ' aria-current="page"' : '') + '><span>' + Hx('SayEveryPostOfTheSite', "Every post of the site") + '</span></a>' : '') + '</nav>'
      + '<p class="dim agrhow">' + Hx('SayAPostAsksForASignatureWhenItReferencesInNewP9hjg', "A post asks for a signature when it references {}: in New Post, open the forms and pick {}. Whoever presses Sign on it writes their full name or draws their signature, and agrees to the terms of signing.", '<code>@AgreementSign</code>', '<b>' + esc(form) + '</b>') + '</p>'
      + (r.rows.length ? '<ul class="agrlist" id="agrlist">' + r.rows.map(agrRow).join('') + '</ul>' + (r.more ? '<p class="lvmore"><button type="button" class="btn small line" data-agrmore="' + esc(r.more) + '">' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
        : empty(Tx('SayNothingHereYet', "Nothing here yet"), r.tab === 'signed' ? Tx('SayWhatYouSignShowsHereWithTheSignatureYouGaveA9j9m', "What you sign shows here, with the signature you gave and when.") : Tx('SayAPostOfYoursThatAsksForASignatureShowsHereWi2k8e', "A post of yours that asks for a signature shows here, with everyone who signed it.")));
  };
  document.addEventListener('click', async e => {
    const x = e.target.closest('[data-agrx]');
    if (x) { const own = x.dataset.agrown;
      if (!(await sure(own ? Tx('SayTakeYourSignatureBack392g', "Take your signature back?") : Tx('SayTakeBackTheSignatureOf6n4l', "Take back the signature of {}?", x.dataset.agrwho || ''), Tx('SayTakeItBack', "Take it back"), Tx('SayTheSignatureIsVoidedOnTheLedgerWhichKeepsTha1xqw', "The signature is voided on the ledger, which keeps that it was given and that it was taken back. The post can be signed again.")))) return;
      const r = await post('/api/agreements/remove', { id: x.dataset.agrx }).catch(() => null); if (r && r.ok) render(); else if (r && r.error) toast(r.error); return; }
    const m = e.target.closest('[data-agrmore]');
    if (m) { m.disabled = true; const r = await get(agrUrl(agr.tab, agr.all, m.dataset.agrmore)).catch(() => null);
      if (!r || !r.rows) { m.disabled = false; return; }
      $('agrlist').insertAdjacentHTML('beforeend', r.rows.map(agrRow).join('')); if (r.more) { m.dataset.agrmore = r.more; m.disabled = false; } else m.parentNode.remove(); } });

