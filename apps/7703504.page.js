  /* Expenses (Shervin, 16 December 2026, 12:28 am; apps/7703504.js): a member logs an expense. The amount, in the currency of
     the project it is for; the property, found by typing its nickname, title or address among the listings Genie is on for;
     a title; and a photo of the receipt, sent first and kept sealed. All four are needed. Sent, it is a post that Payroll
     pays back in the period it was written in. Under the form, the member's own expenses, newest first. */
  const ex = { project: '', listing: null, receipt: null, busy: false, data: null, hot: -1 };
  views.expenses = async () => {
    document.title = W('Expenses') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/expenses' + (ex.project ? '?project=' + encodeURIComponent(ex.project) : ''));
    if (!r || !r.ok) return appHead('Expenses') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    ex.data = r; ex.project = r.project;
    if (ex.listing && !r.listings.some(l => l.h === ex.listing.h)) ex.listing = null;
    if (r.loading) setTimeout(() => { if (route()[0] === 'expenses') render(); }, 4000);
    if (!r.projects.length) return appHead('Expenses') + empty(Tx('SayNoTeamToLogExpensesForYet', "No team to log expenses for yet"),
      Tx('SayAnExpenseIsForAProjectYouBelongToWhoseCurren309d', "An expense is for a project you belong to whose currency is set. Ask whoever runs your team to add you to it in Projects and to set its currency.")) + exMine(r);
    return appHead('Expenses') + '<div class="pf ex">' + exForm(r) + exMine(r) + '</div>';
  };
  const exProject = r => r.projects.find(p => p.handle === r.project) || r.projects[0];
  function exForm(r) {
    const p = exProject(r), cur = p.currency;
    return '<form class="exform" id="exform" novalidate>'
      + (r.projects.length > 1 ? '<label class="exf"><span>' + Hx('SayProject', "Project") + '</span><select class="field" data-exproj>' + r.projects.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === p.handle ? ' selected' : '') + '>' + esc(x.name) + ' · ' + esc(x.currency.code) + '</option>').join('') + '</select></label>'
        : '<p class="exproj dim">' + Hx('SayForIn7adf', "For {}, in {}", '<b>' + esc(p.name) + '</b>', esc(cur.name)) + '</p>')
      + '<label class="exf"><span>' + Hx('SayAmount', "Amount") + '</span><span class="examt"><b>' + esc(cur.code) + '</b><input class="field" id="examt" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" aria-label="' + esc(Tx('SayAmountIn894i', "Amount in {}", cur.name)) + '"></span></label>'
      + '<div class="exf"><label for="exq">' + Hx('SayProperty', "Property") + '</label>'
        + '<div class="excombo"' + (ex.listing ? ' hidden' : '') + '>' + icon('search') + '<input class="field" id="exq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="exlist" autocomplete="off" placeholder="' + esc(r.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your listings are being read…") : Tx('SayTypeItsNicknameOrAddress', "Type its nickname or address")) + '">'
        + '<ul id="exlist" class="exlist" role="listbox" hidden></ul></div>'
        + '<p class="exchosen" id="exchosen"' + (ex.listing ? '' : ' hidden') + '>' + (ex.listing ? exChosen(ex.listing) : '') + '</p></div>'
      + '<label class="exf"><span>' + Hx('SayTitle', "Title") + '</span><input class="field" id="extitle" maxlength="120" autocomplete="off" placeholder="' + esc(Tx('SayWhatItWasForSuchAsCleaningSupplies3mpl', "What it was for, such as cleaning supplies")) + '"></label>'
      + '<div class="exf"><span>' + Hx('SayReceipt', "Receipt") + '</span><div class="exrc" id="exrc">' + exReceipt() + '</div></div>'
      + '<p class="exsay" id="exsay" role="status" hidden></p>'
      + '<div class="exgo"><button class="btn" type="submit" id="exgo">' + icon('check') + ' ' + Hx('SayLogThisExpense', "Log this expense") + '</button></div></form>';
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
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No listing Genie is on for fits") + '</li>';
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
    if (!lim) return exSay(esc(Tx('SayPhotosCannotBeSentOnThisSiteYet', "Photos cannot be sent on this site yet")), true);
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
    const r = ex.data, p = exProject(r), amt = ($('examt') || {}).value || '', title = (($('extitle') || {}).value || '').trim();
    const v = Number(String(amt).replace(/[^0-9.]/g, ''));
    const miss = !(v > 0) ? Tx('SayWriteTheAmountSuchAs245097r5', "Write the amount, such as 24.50") : !ex.listing ? Tx('SayChooseThePropertyItWasFor', "Choose the property it was for") : !title ? Tx('SayGiveTheExpenseATitle', "Give the expense a title")
      : !ex.receipt ? Tx('SayAddAPhotoOfTheReceipt', "Add a photo of the receipt") : !ex.receipt.handle ? Tx('SayWaitForTheReceiptToFinishSending', "Wait for the receipt to finish sending") : '';
    if (miss) return exSay(esc(miss), true);
    ex.busy = true; const go = $('exgo'); if (go) go.disabled = true;
    const done = await post('/api/expenses', { project: p.handle, amount: amt, listing: ex.listing.h, title, receipt: ex.receipt.handle }).catch(() => null);
    ex.busy = false; if (go) go.disabled = false;
    if (!done || !done.ok) return exSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    const said = Tx('SayLoggedFor8so9', "Logged {} for {}", gbMoney(done.amount, done.currency), ex.listing.t);
    ex.listing = null; ex.receipt = null;
    toast(said, '/' + done.hashtag, Tx('SayOpenIt', "Open it"));
    render();
  }
  // the member's own expenses, newest first
  function exMine(r) {
    if (!r.mine || !r.mine.length) return '<p class="pad dim exnone">' + Hx('SayYourExpensesWillBeListedHere731g', "Your expenses will be listed here.") + '</p>';
    const known = new Map(r.listings.map(l => [l.h.toLowerCase(), l.t]));
    return '<h3 class="exh">' + Hx('SayYourExpenses', "Your expenses") + ' <small>' + n(r.mine.length) + '</small></h3><ul class="exmine">' + r.mine.map(x => {
      const place = x.refs.map(u => known.get(u.handle.toLowerCase())).find(Boolean) || '';
      return '<li><a href="/' + esc(x.hashtag) + '"><span class="ext"><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>' + esc([place, tmStamp(x.time)].filter(Boolean).join(' · ')) + '</small></span>'
        + '<span class="exa">' + (x.amount !== null ? esc(x.currency ? gbMoney(x.amount, x.currency) : String(x.amount)) : '') + '</span></a></li>'; }).join('') + '</ul>';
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
    if (!e.target.closest || !document.querySelector('.pf.ex')) return;
    const pick = e.target.closest('[data-exl]');
    if (pick) { e.preventDefault(); return exPick(pick.dataset.exl); }
    if (e.target.closest('[data-exclear]')) { ex.listing = null; const c = $('exchosen'), combo = document.querySelector('.excombo'); if (c) c.hidden = true; if (combo) { combo.hidden = false; const q = $('exq'); if (q) { q.value = ''; q.focus(); exShow(); } } return; }
    if (!e.target.closest('.excombo')) { const box = $('exlist'); if (box) box.hidden = true; }
  });
  document.addEventListener('change', e => {
    if (e.target.matches && e.target.matches('[data-exfile]')) return exSend(e.target.files && e.target.files[0]);
    if (e.target.matches && e.target.matches('[data-exproj]')) { ex.project = e.target.value; ex.listing = null; render(); }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'exform') { e.preventDefault(); exSubmit(); } });
