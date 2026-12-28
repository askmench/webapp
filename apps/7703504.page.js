  /* Expenses (apps/7703504.js), a tab of Operations and of Financials: what somebody paid for a home, which a payroll pays back to them once it was approved. The form asks for the home, found by its nickname or its
     address (page/homepick.js), the amount, what it was for and the receipt, sent first and kept sealed; once the home is picked it says which payroll that is, in which currency, and who approves it. Under it, what
     was logged: for whoever runs the project everybody's, and first what waits for them. A link with ?p=<nickname> opens the form with that home picked. */
  const ex = { home: null, to: null, off: false, who: '', amount: '', words: '', receipt: null, busy: false, open: false, named: '', space: '' };
  views.expenses = async arg => {
    document.title = W('Expenses') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const want = onOf(arg).entity, p = new URLSearchParams(location.search).get('p') || '', r = await get('/api/expenses' + (want ? '?space=' + encodeURIComponent(want) : ''));
    if (!r || !r.ok) return appHead('Expenses') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (!r.ready) return appHead('Expenses') + empty(Tx('SayIsNotOnThisSiteYet0ibr', "{} is not on this {site} yet", W('Expenses')), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    if (p && ex.named !== p) { ex.named = p; const home = await homeNamed(); if (home) { ex.home = home; ex.to = null; ex.open = true; } }
    ex.space = r.space ? r.space.handle : ''; if (ex.open && r.can) ready = () => exOpen();
    const add = r.can ? '<button type="button" class="btn small" data-exadd>' + icon('plus') + ' ' + Hx('SayNewExpense', "New {expense}") + '</button>' : '', box = '<div class="exbox" id="exbox" hidden></div>';
    if (r.none) return appHead('Expenses', add) + '<div class="pf ex">' + box + empty(Tx('SayNoExpenseYet', "No {expense} yet"), r.can ? Tx('SayLogWhatYouPaidForAHomeWithTheReceiptItIsPaid54r1', "Log what you paid for a home, with the receipt. It is paid back with your {payroll} once it is approved.") : Tx('SayNoListingIsOpenToYouForThisYetAskWhoeverRuns5cg2', "No {listing} is open to you for this yet. Ask whoever runs your {space}")) + '</div>';
    const owed = Object.entries(r.owed).filter(([, v]) => v > 0).map(([c, v]) => gbMoney(v, c)).join(' · '), waits = r.rows.filter(x => x.can), rest = r.rows.filter(x => !x.can);
    return appHead('Expenses', '<span class="pfsum">' + (owed ? Hx('SayToBePaidBack06iv', "{} to be paid back", esc(owed)) : '') + '</span>' + add)
      + '<div class="pf ex" data-exspace="' + esc(r.space.handle) + '">' + (r.spaces.length > 1 ? '<p class="pfchips prps" role="group" aria-label="' + Hx('SayPayroll', "{Payroll}") + '">' + r.spaces.map(x => '<a data-keep class="pfchip' + (x.handle === r.space.handle ? ' on' : '') + '" href="' + esc(appOn('expenses', '@' + x.handle)) + '"' + (x.handle === r.space.handle ? ' aria-pressed="true"' : '') + '>' + esc(x.name) + '</a>').join('') + '</p>' : '') + box
      + (waits.length ? '<h3 class="exh">' + Hx('SayWaitingForYourApproval', "Waiting for your approval") + ' <small>' + n(waits.length) + '</small></h3>' + exList(waits, true) : '')
      + (rest.length ? (waits.length ? '<h3 class="exh">' + Hx('SayAllOthers', "All others") + '</h3>' : '') + exList(rest, r.runs) + (r.more ? '<p class="hint pad">' + Hx('SayTheNewestAreListed5rse', "The newest {} are listed.", n(r.rows.length)) + '</p>' : '')
        : waits.length ? '' : empty(Tx('SayNoExpenseYet', "No {expense} yet"), r.runs ? Tx('SayWhatThePeopleOfThisSpaceLogStandsHereForYouT99pa', "What the people of this {space} log stands here, for you to approve.") : Tx('SayLogWhatYouPaidForAHomeWithTheReceiptItIsPaid54r1', "Log what you paid for a home, with the receipt. It is paid back with your {payroll} once it is approved."))) + '</div>';
  };
  const exList = (rows, runs) => '<ul class="exmine">' + rows.map(x => '<li><a href="/' + esc(x.hashtag) + '">' + (runs ? avatar(x.who || ME, 's') : '') + '<span class="ext"><b>' + esc(x.title) + '</b><small>' + esc(exFacts(x)) + '</small></span><span class="exa' + (x.amount < 0 ? ' off' : '') + '">' + esc(gbMoney(x.amount, x.cur)) + '</span></a>' + exDo(x) + '</li>').join('') + '</ul>';
  // what is said of one under its title: whose it is, the day, how it stands and the payroll that has it, and who logged it for them
  const exFacts = x => [x.who ? x.who.name : '', tmStamp(x.at), x.state === 'waiting' ? Tx('SayWaitsForApproval77bx', "waits for approval") : x.state === 'declined' ? Tx('SayDeclined5drh', "declined") : !x.on ? '' : x.on.shut ? (x.amount < 0 ? Tx('SayTakenOff7ssa', "taken off {}", prDay(x.on.pay)) : Tx('SayPaidBack2u8e', "paid back {}", prDay(x.on.pay))) : Tx('SayApprovedPaidBy5tl5', "approved, paid by {}", prDay(x.on.pay)), x.by ? Tx('SayLoggedBy6c7z', "logged by {}", x.by.name) : ''].filter(Boolean).join(' · ');
  const exDo = x => (x.receipt || x.can ? '<span class="exdo">' + (x.receipt ? '<a class="btn small line" href="' + esc(x.receipt.url) + '" target="_blank" rel="noopener">' + icon('image') + ' ' + Hx('SayReceipt', "Receipt") + '</a>' : '') + (x.can ? '<button type="button" class="btn small" data-exsays="approve" data-item="' + esc(x.hashtag) + '">' + icon('check') + ' ' + Hx('SayApprove', "Approve") + '</button><button type="button" class="btn small line" data-exsays="decline" data-item="' + esc(x.hashtag) + '">' + Hx('SayDecline', "Decline") + '</button>' : '') + '</span>' : '');

  /* ---------- the form ---------- */
  function exOpen() { const box = $('exbox'); if (!box) return; ex.open = true; box.hidden = false; box.innerHTML = exForm(); if (ex.home && !ex.to) exWhere(); else if (!ex.home) { const q = box.querySelector('[data-homeq]'); if (q && !('ontouchstart' in window)) q.focus(); } }
  function exClose() { Object.assign(ex, { open: false, home: null, to: null, off: false, who: '', amount: '', words: '', receipt: null }); const box = $('exbox'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  function exForm() {
    return '<form class="exform" id="exform" novalidate>' + homeField('ex', { home: ex.home }) + '<div id="exto">' + exTo() + '</div>'
      + '<label class="exf"><span>' + Hx('SayAmount', "Amount") + '</span><span class="examt"><b id="excur">' + esc(ex.to && ex.to.currency ? ex.to.currency.code : '$') + '</b><input class="field" id="examt" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="' + esc(ex.amount) + '"></span></label>'
      + '<label class="exf"><span>' + Hx('SayWhatWasThisMoneySpentOn27lj', "What was this money spent on?") + '</span><input class="field" id="exwords" maxlength="160" autocomplete="off" value="' + esc(ex.words) + '"></label>'
      + '<div class="exf"><span>' + Hx('SayReceipt', "Receipt") + '</span><div class="exrc" id="exrc">' + exReceipt() + '</div></div>'
      + '<fieldset class="exf exway"><legend>' + esc(W('PayrollAdds')) + '</legend>' + menuChoices('PayrollAdds').map(e => '<label class="pfchip"><input type="radio" name="exway" value="' + e.key + '"' + (ex.off === (e.key === 'off') ? ' checked' : '') + '> ' + esc(e.name) + '</label>').join('') + '</fieldset>'
      + '<p class="exsay" id="exsay" role="status" hidden></p>'
      + '<div class="exgo"><button class="btn" type="submit" id="exgo">' + icon('check') + ' ' + Hx('SayLogThisExpense', "Log this {expense}") + '</button><button class="btn line" type="button" data-exclose>' + Hx('SayCancel', "Cancel") + '</button></div></form>';
  }
  // where it goes once the home is picked: the payroll, who approves it, and for whoever runs that payroll, whom it is for
  function exTo() {
    const t = ex.to; if (!ex.home || !t) return ''; if (t.none) return '<p class="exsay bad">' + Hx('SayNoPayrollPaysForThatListingYetWhoeverRunsIts1ytq', "No {payroll} pays for that {listing} yet. Whoever runs its {space} starts one in {Payroll}") + '</p>';
    return '<p class="hint">' + (t.sure ? Hx('SayItGoesOnThePayrollOfPaidBy1de1', "It goes on the {payroll} of {}, paid by {}.", esc(t.space.name), esc(prDay(t.period.pay))) : Hx('SayItGoesToAndIsApprovedByApprovedInTimeItIsPai9xta', "It goes to {} and is approved by {}. Approved in time, it is paid by {}.", esc(t.space.name), esc(t.heads.join(', ')), esc(prDay(t.period.pay)))) + '</p>'
      + (t.people && t.people.length ? '<label class="exf"><span>' + Hx('SayFor', "For") + '</span><select class="field" id="exwho"><option value="">' + Hx('SayMe', "Me") + '</option>' + t.people.map(x => '<option value="' + esc(x.handle) + '"' + (ex.who === x.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' : '');
  }
  async function exWhere() {
    const home = ex.home, r = await get('/api/expenses?view=for&listing=' + encodeURIComponent(home.h)).catch(() => null); if (ex.home !== home) return; ex.to = r && r.ok ? r : null;
    if (ex.to && !(ex.to.people || []).some(x => x.handle === ex.who)) ex.who = ''; const at = $('exto'), cur = $('excur'); if (at) at.innerHTML = exTo(); if (cur) cur.textContent = ex.to && ex.to.currency ? ex.to.currency.code : '$';
  }
  const exReceipt = () => ex.receipt
    ? '<figure class="exshot">' + (ex.receipt.pic ? '<img src="' + esc(ex.receipt.url) + '" alt="' + Hx('SayTheReceipt', "The receipt") + '">' : '<span class="exdoc">' + icon('file') + ' ' + esc(ex.receipt.name) + '</span>') + '<figcaption>' + (ex.receipt.handle ? icon('circle-check') + ' ' + Hx('SaySentKeptPrivate8upk', "Sent, kept private") : esc(ex.receipt.said || '')) + '</figcaption></figure><label class="btn small line">' + Hx('SayAnotherFile', "Another file") + '<input type="file" accept="' + exKinds() + '" data-exfile hidden></label>'
    : '<label class="btn line exup">' + icon('image') + ' ' + (exPdf() ? Hx('SayAddTheReceiptAPhotoOrAPDF6eil', "Add the receipt: a photo or a PDF") : Hx('SayAddAPhotoOfTheReceipt', "Add a photo of the receipt")) + '<input type="file" accept="' + exKinds() + '" data-exfile hidden></label>';
  const exPdf = () => !!(SITE.uploads && SITE.uploads.document), exKinds = () => 'image/*' + (exPdf() ? ',application/pdf' : '');
  const exSay = (text, bad) => { const s = $('exsay'); if (!s) return; s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.innerHTML = text; };
  // the receipt: a photo, made smaller where it is large, or a PDF, sent sealed, so that it opens only for those who may read the expense
  async function exSend(file) {
    if (!file) return; const lim = SITE.uploads, pic = /^image\//.test(file.type), doc = file.type === 'application/pdf' && exPdf(), put = () => { if ($('exrc')) $('exrc').innerHTML = exReceipt(); }, no = text => { ex.receipt = null; put(); exSay(esc(text), true); };
    if (!lim) return no(Tx('SayPhotosCannotBeSentOnThisSiteYet', "Photos cannot be sent on this {site} yet")); if (!pic && !doc) return no(exPdf() ? Tx('SayAReceiptIsAPhotoOrAPDF9l7y', "A receipt is a photo or a PDF") : Tx('SayAReceiptIsAPhotoTakeOneOrChooseAPictureOfIt56b9', "A receipt is a photo: take one, or choose a picture of it"));
    const mine = ex.receipt = { url: pic ? URL.createObjectURL(file) : '', pic, name: file.name, said: Tx('SayPreparing7yml', "Preparing…") }; put(); exSay('');
    const blob = pic ? await smaller(file) : file, most = pic ? lim.photo : lim.document; if (blob.size > most) return no(Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", sizeOf(most)));
    const r = await sendFile(blob, part => { if (ex.receipt === mine && !mine.handle) { mine.said = Tx('SaySending6948', "Sending: {}%", Math.round(part * 100)); const f = document.querySelector('.exshot figcaption'); if (f) f.textContent = mine.said; } }, true); if (ex.receipt !== mine) return;
    if (!r || !r.ok) return no((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); mine.handle = r.handle; put();
  }
  async function exSubmit() {
    if (ex.busy) return; const v = Number(String(ex.amount).replace(/[^0-9.]/g, '')), words = ex.words.trim();
    const miss = !ex.home ? Tx('SayChooseTheListingItWasFor', "Choose the {listing} it was for") : !(v > 0) ? Tx('SayWriteTheAmountSuchAs245097r5', "Write the amount, such as 24.50") : !words ? Tx('SaySayWhatItWasFor', "Say what it was for") : !ex.receipt && !ex.off ? Tx('SayAddTheReceipt', "Add the receipt") : ex.receipt && !ex.receipt.handle ? Tx('SayWaitForTheReceiptToFinishSending', "Wait for the receipt to finish sending") : ''; if (miss) return exSay(esc(miss), true);
    ex.busy = true; const go = $('exgo'); if (go) go.disabled = true;
    const done = await post('/api/expenses', { listing: ex.home.h, amount: ex.amount, words, off: ex.off, person: ex.who || undefined, receipt: ex.receipt ? ex.receipt.handle : undefined }).catch(() => null); ex.busy = false; if (go) go.disabled = false;
    if (!done || !done.ok) return exSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    toast(done.waits ? Tx('SayLoggedApprovesIt035h', "Logged. {} approves it", done.for.join(', ')) : Tx('SayLoggedItIsOnThePayrollOf2uap', "Logged. It is on the {payroll} of {}", done.space.name), '/' + done.hashtag, Tx('SayOpenIt', "Open it")); exClose();
    const at = appOn('expenses', '@' + done.space.handle); if (low(done.space.handle) !== low(ex.space) || location.search.includes('p=')) history.replaceState(null, '', at); render();
  }
  document.addEventListener('homepicked', e => { if (e.target.dataset.homepick !== 'ex') return; ex.home = e.detail; ex.to = null; const at = $('exto'); if (at) at.innerHTML = ''; exSay(''); if (ex.home) { exWhere(); const a = $('examt'); if (a && !a.value) a.focus(); } });
  document.addEventListener('input', e => { if (!e.target.closest || !e.target.closest('#exform')) return; if (e.target.id === 'examt') ex.amount = e.target.value; else if (e.target.id === 'exwords') ex.words = e.target.value; const s = $('exsay'); if (s && !s.hidden) exSay(''); });
  document.addEventListener('change', e => { if (!e.target.matches) return; if (e.target.matches('[data-exfile]')) return exSend(e.target.files && e.target.files[0]); if (e.target.name === 'exway') ex.off = e.target.value === 'off'; else if (e.target.id === 'exwho') ex.who = e.target.value; });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return; const says = e.target.closest('[data-exsays]');
    if (e.target.closest('[data-exadd]')) { e.preventDefault(); return ex.open && $('exbox') && !$('exbox').hidden ? exClose() : exOpen(); } if (e.target.closest('[data-exclose]')) { e.preventDefault(); return exClose(); } if (!says) return;
    e.preventDefault(); const row = says.closest('li'), all = [...row.querySelectorAll('[data-exsays]')]; for (const b of all) b.disabled = true;
    const r = await post('/api/expenses', { do: 'decide', space: says.closest('[data-exspace]').dataset.exspace, item: says.dataset.item, to: says.dataset.exsays }).catch(() => null);
    if (!r || !r.ok) { for (const b of all) b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } toast(says.dataset.exsays === 'approve' ? Tx('SayApproved', "Approved") : Tx('SayDeclined', "Declined")); render();
  });
  document.addEventListener('submit', e => { if (e.target.id === 'exform') { e.preventDefault(); exSubmit(); } });
