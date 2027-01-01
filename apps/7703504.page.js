  /* Log Expense (apps/7703504.js), a tab of Operations and of Financials: what somebody paid for a home, which a payroll pays back to them once it was approved. Its page lists what is pending, of every payroll the member
     sees something of: until it was approved, and then until the payroll that has it is paid; and behind a press what is settled (apps/7938657.page.reports.js). For whoever runs a payroll, everybody's, each with a yes and a no
     beside it. The form stands in a window, opened there or from a task about a home. It asks for the home, found by its nickname or its address (page/homepick.js), the amount, what it was for, and the receipt, a
     photo of what was bought, or both (apps/12524.page.js); once the home is picked it says which payroll that is, in which currency, who approves it, and what the amount does to it. Who logs it is fixed; whom it is for is
     chosen only by whoever may log for others, who may also leave the home out and say which payroll it goes on. What it asks it asks in the words of the tree of intents it is on Mench (apps/6016312.trees.js), where the reader may
     read one. */
  const ex = { home: null, to: null, who: '', amount: '', words: '', busy: false, space: '', any: false, own: [], most: 1, asks: null };
  // a question of the form as its tree asks it, or in the site's own words where this reader may read none; and what is said under it
  // (there is a tree for each country: that of the one that pays for the home, or, while none is picked, what all of them say)
  const exTree = part => { const all = ex.asks || [], at = ex.to && ex.to.space ? all.filter(f => f.kept.includes(ex.to.space.handle)) : all, said = (at.length ? at : all).map(f => f[part]).filter(Boolean); return said.length && said.every(q => q.t === said[0].t) ? said[0] : null; };
  const exAsk = (part, own) => { const q = exTree(part); return q ? esc(q.t) : own; }, exSays = (part, own) => { const q = exTree(part); return q && q.about ? sapText(q.about) : own; }, exHowMuch = () => exAsk('amount', Hx('SayAmount', "Amount"));
  views.expenses = async () => {
    if (!NARROWS.has('expenses')) { const s = sapOf('expenses'); narrows('expenses', { redraw: () => sapAgain(s), keys: sapKeys(s) }); }
    document.title = W('Expenses') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/expenses' + (repDone() ? '?done=1' : ''));
    if (!r || !r.ok) return appHead('Expenses') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (!r.ready) return appHead('Expenses') + empty(Tx('SayIsNotOnThisSiteYet0ibr', "{} is not on this {site} yet", W('Expenses')), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    repNamed('expenses', r.can); const s = repRows('expenses', 'ExpenseColumns', { what: 'title', listing: 'entity', amount: 'money', who: 'by', at: 'time', files: 'file', payroll: 'said', state: 'state', does: 'does' }, r.rows, exCells);
    return appHead('Expenses', repBar('expenses', r, r.can ? repNew('expenses', W('Expenses')) : '')) + '<div class="pf ex sap" data-sap="expenses">'
      + repList(s, [Tx('SayNoExpenseIsPending', "No {expense} is pending"), r.runs ? Tx('SayWhatThePeopleOfYourSpacesLogStandsHereUntilA8257', "What the people of your {spaces} log stands here until {a payroll} has paid it.") : r.can ? Tx('SayLogWhatYouPaidForAHomeWithTheReceiptItIsPaid54r1', "Log what you paid for a home, with the receipt. It is paid back with your {payroll} once it is approved.") : Tx('SayNoListingIsOpenToYouForThisYetAskWhoeverRuns5cg2', "No {listing} is open to you for this yet. Ask whoever runs your {space}")])
      + (r.more ? '<p class="hint pad">' + Hx('SayTheNewestAreListed5rse', "The newest {} are listed.", n(r.rows.length)) + '</p>' : '') + '</div>';
  };
  // what a line says: what it was for, its home, how much, whose it is, when, its receipt, the payroll that has it or who has to say yes first, and how it stands
  function exCells(x) {
    const paid = x.on && x.on.paid, off = x.amount < 0, who = x.who || ME, state = x.state === 'approved' ? (paid ? 'Finished' : 'Working') : x.state === 'waiting' ? 'Pending' : 'Cancelled', act = (to, label, line) => '<button type="button" class="btn small' + (line ? ' line' : '') + '" data-exsays="' + to + '" data-item="' + esc(x.hashtag) + '" data-exspace="' + esc(x.space.handle) + '">' + label + '</button>';
    const on = x.on ? '<span>' + esc(x.space.name) + '</span><small>' + esc(prSpan(x.on)) + ' · ' + esc(paid ? Tx('SayPaidOn0qd6', "paid on {}", prDay(dayOf(new Date(paid)))) : Tx('SayPaidBy2xp3', "paid by {}", prDay(x.on.pay))) + '</small>' : x.state === 'waiting' ? '<span>' + esc(x.space.name) + '</span><small>' + (x.with.length ? Hx('SayOnceApprovesIt1rtb', "once {} approves it", esc(anyOf(x.with.map(u => u.name)))) : '') + '</small>' : '';
    return { title: x.title, what: { t: x.title.includes(': ') ? x.title.slice(x.title.indexOf(': ') + 2) : x.title }, listing: x.place ? { t: x.place } : null, amount: { t: gbMoney(x.amount, x.cur), v: x.amount }, who: { t: who.name || who.handle, h: who.handle }, at: { w: x.at }, files: x.files.length ? { x: exShows(x.files) } : null,
      payroll: on ? { x: '<span class="reptwo">' + on + '</span>', v: x.on ? x.on.start : '' } : null, state: repState(state), does: x.can ? { x: '<span class="exdo">' + act('approve', icon('check') + ' ' + Hx('SayApprove', "Approve")) + act('decline', Hx('SayDecline', "Decline"), true) + '</span>' } : null };
  }
  const exShows = files => { const pics = files.filter(f => f.kind !== 'document'); return (pics.length ? '<span data-media="' + esc(JSON.stringify(pics)) + '"><button type="button" class="btn small line" data-zoom="0">' + icon('image') + ' ' + (pics.length > 1 ? Hx('SayPhotos4jyp', "{} photos", n(pics.length)) : Hx('SayPhoto', "Photo")) + '</button></span>' : '') + files.filter(f => f.kind === 'document').map(paperLink).join(''); };

  /* ---------- the form, in a window ---------- */
  async function exOpen(home = null) {
    const [r, is] = await Promise.all([get('/api/expenses?view=form').catch(() => null), home ? homeIs(home) : null]); if (!r || !r.ok || !r.can) return toast((r && r.error) || (r && r.ok ? Tx('SayNoListingIsOpenToYouForThisYetAskWhoeverRuns5cg2', "No {listing} is open to you for this yet. Ask whoever runs your {space}") : Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")));
    Object.assign(ex, { home: is, to: null, who: '', amount: '', words: '', any: !!r.any, cur: r.cur || '', own: r.own || [], space: ((r.own || [])[0] || {}).handle || '', most: r.files, asks: r.asks || null });
    const d = dialog(W('Expenses'), pic('Expenses', 'receipt'), '<div class="ex" tabindex="-1" autofocus>' + exForm() + '</div>' + repEnd(Hx('SayLogThisExpense', "Log this {expense}")), { exgo: 1 }); dlgApp('Expenses');
    d.addEventListener('close', () => { photosGone('ex'); Object.assign(ex, { home: null, to: null }); }, { once: true }); if (ex.home || ex.any) exWhere(); if (!ex.home) hpFocus(d);
  }
  function exForm() {
    const fixed = (name, who) => '<div class="exf"><span>' + name + '</span><p class="exfixed">' + icon('lock') + ' ' + esc(who) + '</p></div>', me = ME.name || ME.handle;
    return '<div class="exform" id="exform">' + homeField('ex', { home: ex.home, name: exAsk('listing', ''), hint: ex.any ? Hx('SayLeaveItOutForWhatIsForNoListingSuchAsAnAdvan2nc1', "Leave it out for what is for no {listing}, such as an advance") : exSays('listing', '') }) + '<div id="exnone">' + exNone() + '</div><div id="exto">' + exTo() + '</div>'
      + '<div class="extwo">' + fixed(Hx('SayLoggedBy', "Logged by"), me) + '<div id="exfor">' + (ex.any ? exFor() : fixed(Hx('SayFor', "For"), me)) + '</div></div>'
      + '<label class="exf"><span id="exmuch">' + exHowMuch() + '</span><span class="examt"><b id="excur">' + esc(exCur()) + '</b><input class="field" id="examt" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="' + esc(ex.amount) + '">' + (ex.any ? '<button type="button" class="btn small line" data-exsign title="' + Hx('SayAboveOrBelow04xzt', "Above or below 0") + '" aria-label="' + Hx('SayAboveOrBelow04xzt', "Above or below 0") + '">±</button>' : '') + '</span>'
        + '<small>' + (ex.any ? Hx('SayWhatWasAlreadyPaidWithSomebodysOwnMoneyTheyG0yhp', "What was already paid with somebody's own money: they get it back. An amount below 0 is taken off what they are paid, such as an advance.") : exSays('amount', Hx('SayWhatYouAlreadyPaidYourselfYouGetItBackAnAmou5zhh', "What you already paid yourself: you get it back. An amount below 0 is taken off what you are paid."))) + '</small></label><p class="exdoes" id="exdoes" role="status">' + exDoes() + '</p>'
      + '<label class="exf"><span>' + exAsk('words', Hx('SayWhatIsTheMoneyFor28ak', "What is the money for?")) + '</span><input class="field" id="exwords" maxlength="' + longest('CharactersInWhatAnExpenseWasFor') + '" autocomplete="off" value="' + esc(ex.words) + '"></label>'
      + '<div class="exf"><span>' + exAsk('files', Hx('SayTheReceiptAPhotoOfWhatYouBoughtOrBoth4f08', "The receipt, a photo of what you bought, or both")) + '</span>' + photoField('ex', { label: Hx('SayAddAPhotoOrAPDF7w7t', "Add a photo or a PDF"), paper: true, most: ex.most }) + '</div>'
      + '</div>';
  }
  // something that is for no home, by whoever may log for others: which payroll it goes on, where they run several
  const exNone = () => (!ex.any || ex.home || ex.own.length < 2 ? '' : '<label class="exf"><span>' + Hx('SayWhichPayroll', "Which {payroll}") + '</span><select class="field" id="exspace">' + ex.own.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === ex.space ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>');
  const exCur = () => (ex.to && ex.to.currency ? ex.to.currency.code : ex.cur || '$'), exPeople = () => (ex.to && ex.to.people) || [];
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
  const exSay = text => { const f = document.querySelector('[data-exgo]'); if (f) sayIn(f, text); };
  async function exSubmit(form) {
    if (ex.busy) return; const v = exValue(), words = ex.words.trim(), had = form.querySelectorAll('[data-photos="ex"] .phone').length;
    const miss = !ex.home && !(ex.any && ex.to && !ex.to.none) ? Tx('SayChooseTheListingItWasFor', "Choose the {listing} it was for") : !v ? Tx('SayWriteTheAmountSuchAs245097r5', "Write the amount, such as 24.50") : !words ? Tx('SaySayWhatItWasFor', "Say what it was for") : !had && !(v < 0 && ex.any) ? Tx('SayAddTheReceiptAPhotoOfWhatYouBoughtOrBoth3qq3', "Add the receipt, a photo of what you bought, or both") : ''; if (miss) return exSay(miss);
    ex.busy = true; const end = repBusy(form); if (photosIn('ex').length < had) end.waits(); await photosThere('ex');
    const done = await post('/api/expenses', { listing: ex.home ? ex.home.h : undefined, space: ex.home ? undefined : ex.to.space.handle, amount: ex.amount, words, person: ex.who || undefined, files: photosIn('ex') }).catch(() => null); ex.busy = false; end();
    if (!done || !done.ok) return exSay((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    repSent(form, done.waits ? Tx('SayLoggedApprovesIt035h', "Logged. {} approves it", anyOf(done.for)) : Tx('SayLoggedItIsOnThePayrollOf2uap', "Logged. It is on the {payroll} of {}", done.space.name), done.hashtag);
  }
  document.addEventListener('homepicked', e => { if (e.target.dataset.homepick !== 'ex') return; Object.assign(ex, { home: e.detail, to: null }); const no = $('exnone'); if (no) no.innerHTML = exNone(); exSaid(); exSay(''); if (ex.home || ex.any) exWhere(); if (ex.home) { const a = $('examt'); if (a && !a.value) a.focus(); } });
  document.addEventListener('input', e => { if (!e.target.closest || !e.target.closest('#exform')) return; if (e.target.id === 'examt') { ex.amount = e.target.value; $('exdoes').innerHTML = exDoes(); } else if (e.target.id === 'exwords') ex.words = e.target.value; exSay(''); });
  document.addEventListener('photoschange', e => { if (e.target.dataset.photos === 'ex' && !ex.busy) exSay(''); });
  document.addEventListener('change', e => { if (e.target.id === 'exwho') { ex.who = e.target.value; $('exdoes').innerHTML = exDoes(); } else if (e.target.id === 'exspace') { ex.space = e.target.value; ex.to = null; exSaid(); exWhere(); } });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return; const says = e.target.closest('[data-exsays]');
    if (e.target.closest('[data-exsign]')) { e.preventDefault(); const a = $('examt'), t = a.value.trim().replace(/[\u2212\u2013\u2014]/g, '-'); a.value = ex.amount = t.startsWith('-') ? t.slice(1) : '-' + t; $('exdoes').innerHTML = exDoes(); return a.focus(); }
    if (!says) return; e.preventDefault(); const row = says.closest('tr'), all = [...row.querySelectorAll('[data-exsays]')]; for (const b of all) b.disabled = true;
    const r = await post('/api/expenses', { do: 'decide', space: says.dataset.exspace, item: says.dataset.item, to: says.dataset.exsays }).catch(() => null);
    if (!r || !r.ok) { for (const b of all) b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } toast(says.dataset.exsays === 'approve' ? Tx('SayApproved', "Approved") : Tx('SayDeclined', "Declined")); render();
  });
  document.addEventListener('submit', e => { if (e.target.dataset && e.target.dataset.exgo) { e.preventDefault(); exSubmit(e.target); } });
