  /* Reports, Owners and Finance (Shervin, 18 and 22 December 2026; homenumbers.js, whose name this part shares): a month at a time,
     from one arithmetic. The names of the figures, the columns and the lines are lists of the ledger (@ReportFigures,
     @ReportViews, @OwnerColumns, @FinanceLines). Each currency stands on its own: nothing is converted. */
  const nu = { ym: '', view: 'homes' };
  const nuMonth = (ym, month = 'long') => new Date(ym + '-15T12:00:00').toLocaleDateString(undefined, { month, year: 'numeric' });
  const nuBy = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]), nuMain = o => (nuBy(o)[0] || [''])[0];
  const nuMoney = o => { const l = nuBy(o).filter(x => x[1]); return l.length ? l.map(([c, v]) => pfMoney(Math.round(v), c === '?' ? '' : c)).join(' + ') : '0'; };
  const nuLines = (o, by = o) => nuBy(by).filter(([c]) => (o || {})[c]).map(([c]) => esc(pfMoney(Math.round(o[c]), c === '?' ? '' : c))).join('<br>');      // each currency on a line of its own, the one that brings in most first
  const nuShare = r => r.avail ? Math.round(r.nights / r.avail * 100) + '%' : '';
  // income beside last year's, in percent, in the currency that brings in most
  const nuChange = (r, was) => { const c = nuMain(r.income) || nuMain((was || {}).income), a = (r.income || {})[c] || 0, b = ((was || {}).income || {})[c] || 0, p = b > 0 ? Math.round((a / b - 1) * 100) : null;
    return p === null ? '' : '<span class="nuch ' + (p < 0 ? 'down' : 'up') + '" title="' + esc(nuMoney(was.income)) + '">' + (p > 0 ? '+' : '') + n(p) + '%</span>'; };
  const nuSays = { income: r => nuLines(r.income), occupancy: nuShare, rate: r => nuLines(r.rate, r.income), nights: r => n(r.nights), stays: r => n(r.stays) };      // safe for HTML
  const nuGo = (ym, label, name) => '<button type="button" class="nugo" data-nuym="' + ym + '" aria-label="' + esc(label) + '" title="' + esc(nuMonth(ym)) + '">' + icon(name) + '</button>';
  const nuHead = r => '<p class="nuhead">' + nuGo(r.prev, Tx('SayTheMonthBefore', "The month before"), 'chevron-left') + '<b>' + esc(nuMonth(r.ym)) + '</b>' + nuGo(r.next, Tx('SayTheMonthAfter', "The month after"), 'chevron-right')
    + '<small>' + (r.over ? '' : Hx('SayNotOverYetLastYearIsWhatWasBookedByThisDay94wh', "Not over yet. Last year is what was booked by this day.")) + '</small></p>';
  // the figures of the month, each with last year's beside it
  const nuCards = r => '<ul class="nucards">' + menuChoices('ReportFigures').filter(e => nuSays[e.key]).map(e => { const was = nuSays[e.key](r.was);
    return '<li title="' + esc(e.about || '') + '"><small>' + esc(e.name) + '</small><b>' + (nuSays[e.key](r.total) || '0') + '</b><small>' + [e.key === 'income' ? nuChange(r.total, r.was) : '', r.was.stays && was ? Hx('SayLastYear2hi4', "last year {}", was.replace('<br>', ' + ')) : ''].filter(Boolean).join(' · ') + '</small></li>'; }).join('') + '</ul>';
  // a table: the first column says what a line is, the rest are the figures at least one line has
  const nuTable = (first, rows, name) => { const cell = (e, r) => e.key === 'change' ? nuChange(r, r.was) : nuSays[e.key] ? nuSays[e.key](r) : '', cols = menuChoices('ReportFigures').filter(e => rows.some(r => cell(e, r)));
    return '<div class="nuwrap"><table class="nutable"><thead><tr><th>' + esc(first) + '</th>' + cols.map(e => '<th title="' + esc(e.about || '') + '">' + esc(e.name) + '</th>').join('') + '</tr></thead><tbody>'
      + rows.map(r => '<tr><td>' + name(r) + '</td>' + cols.map(e => '<td>' + cell(e, r) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'; };
  const nuHome = r => '<button type="button" data-pfone="' + esc(r.h) + '">' + esc(r.name || r.t) + '</button>' + (r.sub || r.parent ? '<small>' + esc(r.sub || r.parent) + '</small>' : '');
  const nuOwner = r => r.owners && r.owners.length ? r.owners.map(o => '<a href="' + esc(urlOf('owners') + '/' + o.h) + '">' + esc(o.name) + '</a>').join(', ') : r.h ? '<a href="' + esc(urlOf('owners') + '/' + r.h) + '">' + esc(r.name) + '</a>' : esc(r.name || Tx('SayNoOwnerNamed', "No owner named"));
  // what every one of the three does first: signed in, read, and with something to show
  async function nuRead(view, url) {
    document.title = W(APP_VIEWS[view]) + ' | ' + SITE.name;
    if (!ME) return { page: signInFirst() };
    const r = await get(url);
    if (r && r.loading) return { page: pfLoading(APP_VIEWS[view], view, r) };
    if (!r || r.none) return { page: pfNone(APP_VIEWS[view]) };
    return r.ok ? { r } : { page: appHead(APP_VIEWS[view]) + empty(r.gone ? Tx('SayNoHomesOfThisOwnerHere', "No homes of this owner here") : Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || '')) };
  }
  views.hostreports = async () => {
    const { page, r } = await nuRead('hostreports', '/api/hostreports?ym=' + nu.ym + '&view=' + nu.view);
    if (page) return page;
    const tabs = '<nav class="chips">' + menuChoices('ReportViews').map(e => '<a href="#" data-nuview="' + esc(e.key) + '"' + (r.view === e.key ? ' aria-current="page"' : '') + '>' + esc(e.name) + '</a>').join('') + '</nav>';
    const first = (menuChoices('ReportViews').find(e => e.key === r.view) || {}).name || '';
    const name = { homes: nuHome, channels: x => esc(x.name), owners: nuOwner, months: x => '<button type="button" data-nuym="' + x.key + '" data-nuhomes>' + esc(nuMonth(x.key)) + '</button>' }[r.view];
    return appHead(APP_VIEWS.hostreports) + '<div class="pf ex nu">' + tabs + nuHead(r) + nuCards(r) + nuTable(first, r.rows, name) + '</div>';
  };
  // Owners: each with their homes and the month; one opened, their month stay by stay, to print or keep as a PDF
  views.owners = async arg => {
    const { page, r } = await nuRead('owners', '/api/owners?ym=' + nu.ym + (arg ? '&owner=' + encodeURIComponent(arg) : ''));
    if (page) return page;
    if (!arg) return appHead('Owners') + '<div class="pf ex nu">' + nuHead(r) + nuCards(r) + nuTable(W('Owners'), r.rows, x => nuOwner(x) + '<small>' + (x.homes === 1 ? Hx('Say1Home9e75', "1 home") : Hx('SayHomes9t0m', "{} homes", n(x.homes))) + '</small>')
      + (r.without ? '<p class="nunote">' + (r.without === 1 ? Hx('Say1HomeNamesNoOwnerInYourPMS1wbn', "1 home names no owner in your PMS") : Hx('SayHomesNameNoOwnerInYourPMS6ulu', "{} homes name no owner in your PMS", n(r.without))) + '</p>' : '') + '</div>';
    const cells = { dates: x => esc(pfDay(x.in) + ' – ' + pfDay(x.out)), guest: x => '<button type="button" data-pfbook="' + esc(x.h) + '">' + esc(x.guest) + '</button><small>' + esc(x.ch) + '</small>', home: x => esc(x.home.t), nights: x => x.nights === x.of ? n(x.nights) : Hx('SayOf0d97', "{} of {}", n(x.nights), n(x.of)),
      income: x => esc(pfMoney(x.income, x.cur)), clean: x => esc(pfMoney(x.clean, x.cur)), tax: x => esc(pfMoney(x.tax, x.cur)) }, cols = menuChoices('OwnerColumns').filter(e => cells[e.key]), left = e => ['dates', 'guest', 'home'].includes(e.key) ? ' class="nul"' : '';
    return appHead('Owners', '<button type="button" class="btn small line noprint" data-nuprint>' + Hx('SayPrintOrKeepAsPDF8bzo', "Print or keep as PDF") + '</button>') + '<div class="pf ex nu">' + nuHead(r) + '<p class="nuwho"><b>' + esc(r.owner.name) + '</b><br>' + r.homes.map(h => '<button type="button" data-pfone="' + esc(h.h) + '">' + esc(h.t) + '</button>').join(', ') + '</p>' + nuCards(r)
      + (r.lines.length ? '<div class="nuwrap"><table class="nutable"><thead><tr>' + cols.map(e => '<th' + left(e) + '>' + esc(e.name) + '</th>').join('') + '</tr></thead><tbody>' + r.lines.map(x => '<tr>' + cols.map(e => '<td' + left(e) + '>' + cells[e.key](x) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '<p class="nunote">' + Hx('SayNoStaysThisMonth4t3k', "No stays this month.") + '</p>') + '</div>';
  };
  // Finance: what came in and what goes out, then what each channel brought in
  views.hostfinance = async () => {
    const { page, r } = await nuRead('hostfinance', '/api/hostfinance?ym=' + nu.ym);
    if (page) return page;
    const pay = r.payroll && r.payroll.periods ? r.payroll.totals : null, genie = r.genie ? r.genie.fee : null, left = { ...r.total.income };
    for (const o of [pay, genie]) for (const [c, v] of Object.entries(o || {})) left[c] = (left[c] || 0) - v;
    const lines = { income: [nuLines(r.total.income), nuChange(r.total, r.was)], clean: [nuLines(r.total.clean)], tax: [nuLines(r.total.tax)], payroll: [pay ? nuLines(pay) : Hx('SayNoPayPeriodEndsInThisMonth', "No pay period ends in this month")], genie: genie ? [nuLines(genie), Hx('SayOfIncome4a5m', "{}% of income", n(r.genie.rate))] : null, left: [nuLines(left)] };
    return appHead(APP_VIEWS.hostfinance) + '<div class="pf ex nu">' + nuHead(r) + '<ul class="nulines">' + menuChoices('FinanceLines').filter(e => lines[e.key]).map(e => '<li class="nu-' + e.key + '"><span>' + esc(e.name) + '<small>' + esc(e.about || '') + '</small></span><b>' + (lines[e.key][0] || '0') + '</b><em>' + (lines[e.key][1] || '') + '</em></li>').join('') + '</ul>'
      + '<h3 class="exh">' + Hx('SayWhatEachChannelBroughtIn', "What each channel brought in") + '</h3>' + nuTable(Tx('SayChannel', "Channel"), r.channels, x => esc(x.name)) + '</div>';
  };
  document.addEventListener('click', e => {
    const at = s => e.target.closest && e.target.closest(s), ym = at('[data-nuym]'), view = at('[data-nuview]');
    if (ym) { nu.ym = ym.dataset.nuym; if ('nuhomes' in ym.dataset) nu.view = 'homes'; render(); }
    else if (view) { e.preventDefault(); nu.view = view.dataset.nuview; render(); }
    else if (at('[data-nuprint]')) window.print();
  }, true);
