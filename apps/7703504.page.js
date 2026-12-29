  /* Log Expense (apps/7703504.js), a tab of Reports and of Financials: what somebody paid for a home, which a payroll pays back to them once it was approved. The form asks for the home, found by its nickname or its
     address (page/homepick.js), the amount, what it was for, and the receipt, a photo of what was bought, or both (page/photos.js); once the home is picked it says which payroll that is, in which currency, who approves it,
     and what the amount does to it. Who logs it is fixed; whom it is for is chosen only by whoever may log for others, who may also leave the home out. Under it, what was logged: for whoever runs the project everybody's,
     and first what waits for them. A link with ?p=<nickname> opens the form with that home picked. What it asks it asks in the words of the tree of intents it is on Mench (forms.js), where the reader may read one. */
  const ex = { home: null, to: null, who: '', amount: '', words: '', busy: false, open: false, named: '', space: '', any: false, most: 1, asks: null };
  // a question of the form as its tree asks it, or in the site's own words where this reader may read none; and what is said under it
  // (there is a tree for each country: that of the one that pays for the home, or, while none is picked, what all of them say)
  const exTree = part => { const all = ex.asks || [], at = ex.to && ex.to.space ? all.filter(f => f.kept.includes(ex.to.space.handle)) : all, said = (at.length ? at : all).map(f => f[part]).filter(Boolean); return said.length && said.every(q => q.t === said[0].t) ? said[0] : null; };
  const exAsk = (part, own) => { const q = exTree(part); return q ? esc(q.t) : own; }, exSays = (part, own) => { const q = exTree(part); return q && q.about ? sapText(q.about) : own; }, exHowMuch = () => exAsk('amount', Hx('SayAmount', "Amount"));
  views.expenses = async arg => {
    document.title = W('Expenses') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const want = onOf(arg).entity, p = new URLSearchParams(location.search).get('p') || '', r = await get('/api/expenses' + (want ? '?space=' + encodeURIComponent(want) : ''));
    if (!r || !r.ok) return appHead('Expenses') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (!r.ready) return appHead('Expenses') + empty(Tx('SayIsNotOnThisSiteYet0ibr', "{} is not on this {site} yet", W('Expenses')), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    if (p && ex.named !== p) { ex.named = p; const home = await homeNamed(); if (home) { ex.home = home; ex.to = null; ex.open = true; } }
    if (ex.space !== (r.space ? r.space.handle : '') && !ex.home) ex.to = null; Object.assign(ex, { space: r.space ? r.space.handle : '', any: !!r.any, most: r.files, asks: r.asks || null }); if (ex.open && r.can) ready = () => exOpen();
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
  const exFacts = x => [x.who ? x.who.name : '', tmStamp(x.at), x.state === 'waiting' ? (x.amount < 0 ? Tx('SayTakenOffTheNextPayrollOnceItIsApproved1rd3', "taken off the next {payroll} once it is approved") : Tx('SayAddedToTheNextPayrollOnceItIsApproved0m65', "added to the next {payroll} once it is approved")) : x.state === 'declined' ? Tx('SayDeclined5drh', "declined") : !x.on ? ''
    : x.on.shut ? (x.amount < 0 ? Tx('SayTakenOff7ssa', "taken off {}", prDay(x.on.pay)) : Tx('SayPaidBack2u8e', "paid back {}", prDay(x.on.pay))) : x.amount < 0 ? Tx('SayTakenOffThePayrollPaidBy6wvf', "taken off the {payroll} paid by {}", prDay(x.on.pay)) : Tx('SayAddedToThePayrollPaidBy9lx4', "added to the {payroll} paid by {}", prDay(x.on.pay)), x.by ? Tx('SayLoggedBy6c7z', "logged by {}", x.by.name) : ''].filter(Boolean).join(' · ');
  const exShows = files => { const pics = files.filter(f => f.kind !== 'document'); return (pics.length ? '<span data-media="' + esc(JSON.stringify(pics)) + '"><button type="button" class="btn small line" data-zoom="0">' + icon('image') + ' ' + (pics.length > 1 ? Hx('SayPhotos4jyp', "{} photos", n(pics.length)) : Hx('SayPhoto', "Photo")) + '</button></span>' : '') + files.filter(f => f.kind === 'document').map(paperLink).join(''); };
  const exDo = x => (x.files.length || x.can ? '<span class="exdo">' + exShows(x.files) + (x.can ? '<button type="button" class="btn small" data-exsays="approve" data-item="' + esc(x.hashtag) + '">' + icon('check') + ' ' + Hx('SayApprove', "Approve") + '</button><button type="button" class="btn small line" data-exsays="decline" data-item="' + esc(x.hashtag) + '">' + Hx('SayDecline', "Decline") + '</button>' : '') + '</span>' : '');

  /* ---------- the form ---------- */
  function exOpen() { const box = $('exbox'); if (!box) return; ex.open = true; box.hidden = false; box.innerHTML = exForm(); if (!ex.to && (ex.home || ex.any)) exWhere(); if (!ex.home) { const q = box.querySelector('[data-homeq]'); if (q && !('ontouchstart' in window)) q.focus(); } }
  function exClose() { Object.assign(ex, { open: false, home: null, to: null, who: '', amount: '', words: '' }); photosGone('ex'); const box = $('exbox'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  function exForm() {
    const fixed = (name, who) => '<div class="exf"><span>' + name + '</span><p class="exfixed">' + icon('lock') + ' ' + esc(who) + '</p></div>', me = ME.name || ME.handle;
    return '<form class="exform" id="exform" novalidate>' + homeField('ex', { home: ex.home, name: exAsk('listing', ''), hint: ex.any ? Hx('SayLeaveItOutForWhatIsForNoListingSuchAsAnAdvan2nc1', "Leave it out for what is for no {listing}, such as an advance") : exSays('listing', '') }) + '<div id="exto">' + exTo() + '</div>'
      + '<div class="extwo">' + fixed(Hx('SayLoggedBy', "Logged by"), me) + '<div id="exfor">' + (ex.any ? exFor() : fixed(Hx('SayFor', "For"), me)) + '</div></div>'
      + '<label class="exf"><span id="exmuch">' + exHowMuch() + '</span><span class="examt"><b id="excur">' + esc(exCur()) + '</b><input class="field" id="examt" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="' + esc(ex.amount) + '">' + (ex.any ? '<button type="button" class="btn small line" data-exsign title="' + Hx('SayAboveOrBelow04xzt', "Above or below 0") + '" aria-label="' + Hx('SayAboveOrBelow04xzt', "Above or below 0") + '">±</button>' : '') + '</span>'
        + '<small>' + (ex.any ? Hx('SayWhatWasAlreadyPaidWithSomebodysOwnMoneyTheyG0yhp', "What was already paid with somebody's own money: they get it back. An amount below 0 is taken off what they are paid, such as an advance.") : exSays('amount', Hx('SayWhatYouAlreadyPaidYourselfYouGetItBackAnAmou5zhh', "What you already paid yourself: you get it back. An amount below 0 is taken off what you are paid."))) + '</small></label><p class="exdoes" id="exdoes" role="status">' + exDoes() + '</p>'
      + '<label class="exf"><span>' + exAsk('words', Hx('SayWhatIsTheMoneyFor28ak', "What is the money for?")) + '</span><input class="field" id="exwords" maxlength="160" autocomplete="off" value="' + esc(ex.words) + '"></label>'
      + '<div class="exf"><span>' + exAsk('files', Hx('SayTheReceiptAPhotoOfWhatYouBoughtOrBoth4f08', "The receipt, a photo of what you bought, or both")) + '</span>' + photoField('ex', { label: Hx('SayAddAPhotoOrAPDF7w7t', "Add a photo or a PDF"), paper: true, most: ex.most }) + '</div>'
      + '<p class="exsay" id="exsay" role="status" hidden></p>'
      + '<div class="exgo"><button class="btn" type="submit" id="exgo">' + icon('check') + ' ' + Hx('SayLogThisExpense', "Log this {expense}") + '</button><button class="btn line" type="button" data-exclose>' + Hx('SayCancel', "Cancel") + '</button></div></form>';
  }
  const exCur = () => (ex.to && ex.to.currency ? ex.to.currency.code : '$'), exPeople = () => (ex.to && ex.to.people) || [];
  // whom it is for: chosen by whoever may log for others, once it is known which payroll it goes on; everybody else sees their own name, fixed
  const exFor = () => '<label class="exf"><span>' + Hx('SayFor', "For") + '</span><select class="field" id="exwho"' + (exPeople().length ? '' : ' disabled') + '><option value="">' + esc(ME.name || ME.handle) + '</option>' + exPeople().map(x => '<option value="' + esc(x.handle) + '"' + (ex.who === x.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>';
  // an amount as it is typed, read as the server reads it (typed, apps/7703504.js): below 0 with a minus before its first digit
  const exValue = () => { const t = String(ex.amount).replace(/[\u2212\u2013\u2014]/g, '-'), m = /\d+(?:[.,]\d+)?/.exec(t.replace(/,(?=\d{3}\b)/g, '')); return m ? Math.round(Number(m[0].replace(',', '.')) * 100) / 100 * (/^[^\d]*-/.test(t) ? -1 : 1) : 0; };
  // what it does to a payroll, said as it is typed: whose, how much, and when that one is paid
  function exDoes() {
    const v = exValue(), t = ex.to; if (!v || !t || t.none) return ''; const other = ex.who && exPeople().find(x => x.handle === ex.who), sum = '<b>' + esc(gbMoney(Math.abs(v), t.currency.code)) + '</b>', on = esc(prDay(t.period.pay));
    return other ? (v < 0 ? Hx('SayIsTakenOffTheNextPayrollOfPaidBy0hsu', "{} is taken off the next {payroll} of {}, paid by {}", sum, esc(other.name), on) : Hx('SayIsAddedToTheNextPayrollOfPaidBy11ea', "{} is added to the next {payroll} of {}, paid by {}", sum, esc(other.name), on)) : v < 0 ? Hx('SayIsTakenOffYourNextPayrollPaidBy7lid', "{} is taken off your next {payroll}, paid by {}", sum, on) : Hx('SayIsAddedToYourNextPayrollPaidBy4mex', "{} is added to your next {payroll}, paid by {}", sum, on);
  }
  // where it goes: the payroll of the listing that is picked, or the one that is open where it is for none, and who approves it
  function exTo() {
    const t = ex.to; if (!t || (!ex.home && !ex.any)) return ''; if (t.none) return ex.home ? '<p class="exsay bad">' + Hx('SayNoPayrollPaysForThatListingYetWhoeverRunsIts1ytq', "No {payroll} pays for that {listing} yet. Whoever runs its {space} starts one in {Payroll}") + '</p>' : '';
    return '<p class="hint">' + (t.sure ? Hx('SayItGoesOnThePayrollOf6zk3', "It goes on the {payroll} of {}.", esc(t.space.name)) : Hx('SayItGoesOnThePayrollOfOnceApprovesIt8vl0', "It goes on the {payroll} of {} once {} approves it.", esc(t.space.name), esc(anyOf(t.heads)))) + '</p>';
  }
  function exSaid() { const at = $('exto'), cur = $('excur'), who = $('exfor'), does = $('exdoes'), much = $('exmuch'); if (much) much.innerHTML = exHowMuch(); if (at) at.innerHTML = exTo(); if (cur) cur.textContent = exCur(); if (who && ex.any) who.innerHTML = exFor(); if (does) does.innerHTML = exDoes(); }
  async function exWhere() {
    const home = ex.home, r = await get('/api/expenses?view=for' + (home ? '&listing=' + encodeURIComponent(home.h) : '&space=' + encodeURIComponent(ex.space))).catch(() => null); if (ex.home !== home) return; ex.to = r && r.ok ? r : null;
    if (!exPeople().some(x => x.handle === ex.who)) ex.who = ''; exSaid();
  }
  const exSay = (text, bad) => { const s = $('exsay'); if (!s) return; s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.innerHTML = text; };
  async function exSubmit() {
    if (ex.busy) return; const v = exValue(), words = ex.words.trim(), had = document.querySelectorAll('[data-photos="ex"] .phone').length;
    const miss = !ex.home && !(ex.any && ex.to && !ex.to.none) ? Tx('SayChooseTheListingItWasFor', "Choose the {listing} it was for") : !v ? Tx('SayWriteTheAmountSuchAs245097r5', "Write the amount, such as 24.50") : !words ? Tx('SaySayWhatItWasFor', "Say what it was for") : !had && !(v < 0 && ex.any) ? Tx('SayAddTheReceiptAPhotoOfWhatYouBoughtOrBoth3qq3', "Add the receipt, a photo of what you bought, or both") : ''; if (miss) return exSay(esc(miss), true);
    ex.busy = true; const go = $('exgo'); if (go) go.disabled = true; exSay(had ? Hx('SayItGoesAsSoonAsTheFilesAreThere', "It goes as soon as the files are there") : ''); await photosThere('ex');
    const done = await post('/api/expenses', { listing: ex.home ? ex.home.h : undefined, space: ex.home ? undefined : ex.to.space.handle, amount: ex.amount, words, person: ex.who || undefined, files: photosIn('ex') }).catch(() => null); ex.busy = false; if (go) go.disabled = false;
    if (!done || !done.ok) return exSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    toast(done.waits ? Tx('SayLoggedApprovesIt035h', "Logged. {} approves it", anyOf(done.for)) : Tx('SayLoggedItIsOnThePayrollOf2uap', "Logged. It is on the {payroll} of {}", done.space.name), '/' + done.hashtag, Tx('SayOpenIt', "Open it")); exClose();
    const at = appOn('expenses', '@' + done.space.handle); if (low(done.space.handle) !== low(ex.space) || location.search.includes('p=')) history.replaceState(null, '', at); render();
  }
  document.addEventListener('homepicked', e => { if (e.target.dataset.homepick !== 'ex') return; Object.assign(ex, { home: e.detail, to: null }); exSaid(); exSay(''); if (ex.home || ex.any) exWhere(); if (ex.home) { const a = $('examt'); if (a && !a.value) a.focus(); } });
  document.addEventListener('input', e => { if (!e.target.closest || !e.target.closest('#exform')) return; if (e.target.id === 'examt') { ex.amount = e.target.value; $('exdoes').innerHTML = exDoes(); } else if (e.target.id === 'exwords') ex.words = e.target.value; const s = $('exsay'); if (s && !s.hidden) exSay(''); });
  document.addEventListener('photoschange', e => { if (e.target.dataset.photos === 'ex' && !ex.busy) exSay(''); });
  document.addEventListener('change', e => { if (e.target.id === 'exwho') { ex.who = e.target.value; $('exdoes').innerHTML = exDoes(); } });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return; const says = e.target.closest('[data-exsays]');
    if (e.target.closest('[data-exsign]')) { e.preventDefault(); const a = $('examt'), t = a.value.trim().replace(/[\u2212\u2013\u2014]/g, '-'); a.value = ex.amount = t.startsWith('-') ? t.slice(1) : '-' + t; $('exdoes').innerHTML = exDoes(); return a.focus(); }
    if (e.target.closest('[data-exadd]')) { e.preventDefault(); return ex.open && $('exbox') && !$('exbox').hidden ? exClose() : exOpen(); } if (e.target.closest('[data-exclose]')) { e.preventDefault(); return exClose(); } if (!says) return;
    e.preventDefault(); const row = says.closest('li'), all = [...row.querySelectorAll('[data-exsays]')]; for (const b of all) b.disabled = true;
    const r = await post('/api/expenses', { do: 'decide', space: says.closest('[data-exspace]').dataset.exspace, item: says.dataset.item, to: says.dataset.exsays }).catch(() => null);
    if (!r || !r.ok) { for (const b of all) b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } toast(says.dataset.exsays === 'approve' ? Tx('SayApproved', "Approved") : Tx('SayDeclined', "Declined")); render();
  });
  document.addEventListener('submit', e => { if (e.target.id === 'exform') { e.preventDefault(); exSubmit(); } });
