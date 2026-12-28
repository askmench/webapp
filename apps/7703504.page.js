  /* Expenses (apps/7703504.js), a tab of Operations: what somebody paid for a home, which a payroll pays back to them. The list is one space's, the newest first: the member's own, or
     everybody's for whoever runs it, each with whose it is. The form that adds one asks for the amount, in the space's currency; the listing, found by typing its nickname, title or
     address among the ones Genie is on for; a title; and a photo of the receipt, sent first and kept sealed. All four are needed. */
  const ex = { space: '', listing: null, receipt: null, busy: false, data: null, hot: -1, open: false };
  views.expenses = async arg => {
    document.title = W('Expenses') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const want = onOf(arg).entity, r = await get('/api/expenses' + (want ? '?space=' + encodeURIComponent(want) : ''));
    if (!r || !r.ok) return appHead('Expenses') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (!r.ready) return appHead('Expenses') + empty(Tx('SayIsNotOnThisSiteYet0ibr', "{} is not on this {site} yet", W('Expenses')), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    if (r.none) return appHead('Expenses') + '<div class="empty"><b>' + Hx('SayNoSpacePaysExpensesBackYet', "No {space} pays {expenses} back yet") + '</b>' + Hx('SayAnExpenseIsPaidBackByASpaceYouBelongToInItsC1lzq', "{An expense} is paid back by {a space} you belong to, in its currency. Whoever runs the {space} sets one in {}.", '<a class="u" href="' + urlOf('spaces') + '">' + esc(W('Workspaces')) + '</a>') + '</div>';
    const owed = Object.entries(r.owed).map(([c, v]) => gbMoney(v, c)).join(' · '), many = r.more ? Hx('SayMoreThanExpenses2ykm', "More than {} {expenses}", n(r.rows.length)) : r.rows.length === 1 ? Hx('Say1Expense0oi8', "1 {expense}") : Hx('SayExpenses8u95', "{} {expenses}", n(r.rows.length));
    if (ex.open) ready = () => { if (r.can) exOpen(r.space.handle); };
    return appHead('Expenses', '<span class="pfsum">' + (r.rows.length ? '<b>' + many + '</b>' + (owed ? ' · ' + Hx('SayToBePaidBack06iv', "{} to be paid back", esc(owed)) : '') : '') + '</span>' + (r.can ? '<button type="button" class="btn small" data-exadd="' + esc(r.space.handle) + '">' + icon('plus') + ' ' + Hx('SayNewExpense', "New {expense}") + '</button>' : ''))
      + '<div class="pf ex">' + (r.spaces.length > 1 ? '<p class="pfchips prps" role="group" aria-label="' + Hx('SaySpace', "{Space}") + '">' + r.spaces.map(x => '<a data-keep class="pfchip' + (x.handle === r.space.handle ? ' on' : '') + '" href="' + esc(appOn('expenses', '@' + x.handle)) + '"' + (x.handle === r.space.handle ? ' aria-pressed="true"' : '') + '>' + esc(x.name) + '</a>').join('') + '</p>' : '')
      + '<div class="exbox" id="exbox" hidden></div>'
      + (r.rows.length ? '<ul class="exmine">' + r.rows.map(x => '<li><a href="/' + esc(x.hashtag) + '">' + (r.runs ? avatar(x.whose || ME, 's') : '') + '<span class="ext"><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>' + esc(exFacts(x)) + '</small></span><span class="exa">' + (x.amount !== null ? esc(gbMoney(x.amount, x.currency)) : '') + '</span></a></li>').join('') + '</ul>' + (r.more ? '<p class="hint pad">' + Hx('SayTheNewestAreListed5rse', "The newest {} are listed.", n(r.rows.length)) + '</p>' : '')
        : empty(Tx('SayNoExpenseYet', "No {expense} yet"), r.can ? Tx('SayAddWhatYouPaidForAHomeWithAPhotoOfTheReceipt2hfx', "Add what you paid for a home, with a photo of the receipt. It is paid back with your next {payroll}.") : Tx('SayWhatThePeopleOfThisSpacePaidForAHomeStandsHe8y98', "What the people of this {space} paid for a home stands here."))) + '</div>';
  };
  // what is said of one under its title: whose it is, the listing, the day, the payroll it is paid back in, and who added it for them
  const exFacts = x => [x.whose ? x.whose.name : '', x.place, tmStamp(x.time), x.paid ? (x.paid.done ? Tx('SayPaidBack2u8e', "paid back {}", prDay(x.paid.pay)) : Tx('SayInThePayroll06yx', "in the {} {payroll}", prSpan(x.paid))) : '', x.by ? Tx('SayAddedBy8px7', "added by {}", x.by.name) : ''].filter(Boolean).join(' · ');
  // the form, over the list: its data is read when it is first opened (the listings take a moment)
  async function exOpen(space) {
    const box = $('exbox'); if (!box) return;
    ex.open = true; box.hidden = false;
    if (!ex.data || ex.space !== space || ex.data.loading) {
      box.innerHTML = '<p class="dim pad">' + Hx('SayReadingYourListings35bt', "Reading your {listings}…") + '</p>';
      const r = await get('/api/expenses?view=form&space=' + encodeURIComponent(space)).catch(() => null);
      if (!r || !r.ok || r.none) { box.innerHTML = '<p class="exsay bad pad">' + esc((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p>'; return; }
      ex.data = r; ex.space = space;
      if (ex.listing && !r.listings.some(l => l.h === ex.listing.h)) ex.listing = null;
      if (r.loading) setTimeout(() => { if (ex.open && $('exbox') && !ex.busy) exOpen(space); }, 4000);
    }
    box.innerHTML = exForm(ex.data);
    const a = $('examt'); if (a && !ex.listing) a.focus();
  }
  function exClose() { ex.open = false; const box = $('exbox'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  function exForm(r) {
    const cur = r.currency;
    return '<form class="exform" id="exform" novalidate>'
      + '<label class="exf"><span>' + Hx('SayAmount', "Amount") + '</span><span class="examt"><b>' + esc(cur.code) + '</b><input class="field" id="examt" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" aria-label="' + esc(Tx('SayAmountIn894i', "Amount in {}", cur.name)) + '"></span></label>'
      + '<div class="exf"><label for="exq">' + Hx('SayListing', "{Listing}") + '</label>'
        + '<div class="excombo"' + (ex.listing ? ' hidden' : '') + '>' + icon('search') + '<input class="field" id="exq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="exlist" autocomplete="off" placeholder="' + esc(r.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : Tx('SayTypeItsNicknameOrAddress', "Type its nickname or address")) + '">'
        + '<ul id="exlist" class="exlist" role="listbox" hidden></ul></div>'
        + '<p class="exchosen" id="exchosen"' + (ex.listing ? '' : ' hidden') + '>' + (ex.listing ? exChosen(ex.listing) : '') + '</p></div>'
      + '<label class="exf"><span>' + Hx('SayTitle', "Title") + '</span><input class="field" id="extitle" maxlength="120" autocomplete="off" placeholder="' + esc(Tx('SayWhatItWasForSuchAsCleaningSupplies3mpl', "What it was for, such as cleaning supplies")) + '"></label>'
      + '<div class="exf"><span>' + Hx('SayReceipt', "Receipt") + '</span><div class="exrc" id="exrc">' + exReceipt() + '</div></div>'
      + '<p class="exsay" id="exsay" role="status" hidden></p>'
      + '<div class="exgo"><button class="btn" type="submit" id="exgo">' + icon('check') + ' ' + Hx('SayAddThisExpense', "Add this {expense}") + '</button><button class="btn line" type="button" data-exclose>' + Hx('SayCancel', "Cancel") + '</button></div></form>';
  }
  const exChosen = l => '<span><b>' + esc(l.t) + '</b>' + (l.address ? '<small>' + esc(l.address) + '</small>' : '') + '</span><button type="button" class="btn small line" data-exclear>' + Hx('SayChange', "Change") + '</button>';
  const exReceipt = () => ex.receipt
    ? '<figure class="exshot"><img src="' + esc(ex.receipt.url) + '" alt="' + esc(Tx('SayTheReceipt', "The receipt")) + '"><figcaption>' + (ex.receipt.handle ? icon('circle-check') + ' ' + Hx('SaySentKeptPrivate8upk', "Sent, kept private") : esc(ex.receipt.said || '')) + '</figcaption></figure>'
      + '<label class="btn small line">' + Hx('SayAnotherPhoto', "Another photo") + '<input type="file" accept="image/*" data-exfile hidden></label>'
    : '<label class="btn line exup">' + icon('image') + ' ' + Hx('SayAddAPhotoOfTheReceipt', "Add a photo of the receipt") + '<input type="file" accept="image/*" data-exfile hidden></label>';
  // the listings that fit what is typed: every word in its nickname, title, address or its multi-unit's name
  function exFind(typed) {
    const r = ex.data, words = low(typed).split(/\s+/).filter(Boolean);
    if (!r || !words.length) return [];
    return r.listings.filter(l => { const hay = low([l.t, l.nick, l.title, l.address, l.parent].join(' ')); return words.every(w => hay.includes(w)); }).slice(0, 30);
  }
  function exShow() {
    const box = $('exlist'), q = $('exq'); if (!box || !q) return;
    const found = exFind(q.value);
    box.hidden = !q.value.trim(); q.setAttribute('aria-expanded', String(!box.hidden));
    ex.hot = found.length ? Math.min(Math.max(ex.hot, 0), found.length - 1) : -1;
    box.innerHTML = found.length ? found.map((l, i) => '<li role="option" id="exo' + i + '" data-exl="' + esc(l.h) + '"' + (i === ex.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(l.t) + '</b><small>' + esc([l.address, l.parent].filter(Boolean).join(' · ')) + '</small></li>').join('')
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No {listing} {Genie} is on for fits") + '</li>';
    if (ex.hot >= 0) q.setAttribute('aria-activedescendant', 'exo' + ex.hot); else q.removeAttribute('aria-activedescendant');
  }
  function exPick(h) {
    const l = ex.data && ex.data.listings.find(x => x.h === h); if (!l) return;
    ex.listing = l;
    const c = $('exchosen'), combo = document.querySelector('.excombo');
    if (c) { c.innerHTML = exChosen(l); c.hidden = false; }
    if (combo) combo.hidden = true;
    const t = $('extitle'); if (t && !t.value) t.focus();
  }
  const exSay = (text, bad) => { const s = $('exsay'); if (!s) return; s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.innerHTML = text; };
  // the receipt: a photo, made smaller where it is large, sent sealed so it opens only for those who may read the expense
  async function exSend(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) return exSay(esc(Tx('SayAReceiptIsAPhotoTakeOneOrChooseAPictureOfIt56b9', "A receipt is a photo: take one, or choose a picture of it")), true);
    const lim = SITE.uploads;
    if (!lim) return exSay(esc(Tx('SayPhotosCannotBeSentOnThisSiteYet', "Photos cannot be sent on this {site} yet")), true);
    ex.receipt = { url: URL.createObjectURL(file), said: Tx('SayPreparing7yml', "Preparing…") }; $('exrc').innerHTML = exReceipt();
    const blob = await smaller(file);
    if (blob.size > lim.photo) { ex.receipt = null; $('exrc').innerHTML = exReceipt(); return exSay(esc(Tx('SayThatPhotoIsTooLargeUpTo1c1e', "That photo is too large: up to {}", sizeOf(lim.photo))), true); }
    const r = await sendFile(blob, part => { if (ex.receipt && !ex.receipt.handle) { ex.receipt.said = Tx('SaySending6948', "Sending: {}%", Math.round(part * 100)); const f = document.querySelector('.exshot figcaption'); if (f) f.textContent = ex.receipt.said; } }, true);
    if (!r || !r.ok) { ex.receipt = null; if ($('exrc')) $('exrc').innerHTML = exReceipt(); return exSay(esc((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true); }
    ex.receipt.handle = r.handle; if ($('exrc')) $('exrc').innerHTML = exReceipt();
    exSay('');
  }
  async function exSubmit() {
    if (ex.busy) return;
    const r = ex.data, amt = ($('examt') || {}).value || '', title = (($('extitle') || {}).value || '').trim();
    const v = Number(String(amt).replace(/[^0-9.]/g, ''));
    const miss = !(v > 0) ? Tx('SayWriteTheAmountSuchAs245097r5', "Write the amount, such as 24.50") : !ex.listing ? Tx('SayChooseTheListingItWasFor', "Choose the {listing} it was for") : !title ? Tx('SayGiveTheExpenseATitle', "Give the {expense} a title")
      : !ex.receipt ? Tx('SayAddAPhotoOfTheReceipt', "Add a photo of the receipt") : !ex.receipt.handle ? Tx('SayWaitForTheReceiptToFinishSending', "Wait for the receipt to finish sending") : '';
    if (miss) return exSay(esc(miss), true);
    ex.busy = true; const go = $('exgo'); if (go) go.disabled = true;
    const done = await post('/api/expenses', { space: r.space, amount: amt, listing: ex.listing.h, title, receipt: ex.receipt.handle }).catch(() => null);
    ex.busy = false; if (go) go.disabled = false;
    if (!done || !done.ok) return exSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    const said = Tx('SayExpenseOfAddedFor9lhn', "{Expense} of {} added for {}", gbMoney(done.amount, done.currency), ex.listing.t);
    ex.listing = null; ex.receipt = null; ex.open = false;
    toast(said, '/' + done.hashtag, Tx('SayOpenIt', "Open it"));
    render();
  }
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#exform') && $('exsay') && !$('exsay').hidden) exSay(''); if (e.target.id === 'exq') { ex.hot = 0; exShow(); } });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'exq') return;
    const found = exFind(e.target.value);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; ex.hot = (ex.hot + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; exShow(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[ex.hot]) exPick(found[ex.hot].h); }
    else if (e.key === 'Escape') { const box = $('exlist'); if (box) box.hidden = true; e.target.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const plus = e.target.closest('[data-exadd]');
    if (plus) { e.preventDefault(); return ex.open && !$('exbox').hidden ? exClose() : exOpen(plus.dataset.exadd); }
    if (!document.querySelector('#exform')) return;
    if (e.target.closest('[data-exclose]')) { e.preventDefault(); ex.listing = null; ex.receipt = null; return exClose(); }
    const pick = e.target.closest('[data-exl]');
    if (pick) { e.preventDefault(); return exPick(pick.dataset.exl); }
    if (e.target.closest('[data-exclear]')) { ex.listing = null; const c = $('exchosen'), combo = document.querySelector('.excombo'); if (c) c.hidden = true; if (combo) { combo.hidden = false; const q = $('exq'); if (q) { q.value = ''; q.focus(); exShow(); } } return; }
    if (!e.target.closest('.excombo')) { const box = $('exlist'); if (box) box.hidden = true; }
  });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-exfile]')) return exSend(e.target.files && e.target.files[0]); });
  document.addEventListener('submit', e => { if (e.target.id === 'exform') { e.preventDefault(); exSubmit(); } });
