  /* Reports (apps/7966592.js), a tab of Financials: a month of the homes, added up by home, by channel, by owner, or month after month, each beside last year. The month and the way it is added up stand in
     the address. Each currency stands on its own: nothing is converted. Owners (apps/7966593.page.js) draws its month with what is here. */
  const rpAsked = name => new URLSearchParams(location.search).get(name) || '', rpAt = () => /^\d{4}-\d{2}$/.test(rpAsked('month')) ? rpAsked('month') : '';
  const rpMonth = ym => new Date(ym + '-15T12:00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const rpBy = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]), rpMain = o => (rpBy(o)[0] || [''])[0], rpCur = (v, c) => pfMoney(Math.round(v), c === '?' ? '' : c), rpMoney = o => rpBy(o).map(([c, v]) => rpCur(v, c)).join(' + ');
  const rpLines = (o, by = o) => rpBy(by).filter(([c]) => (o || {})[c]).map(([c]) => esc(rpCur(o[c], c))).join('<br>');      // each currency on a line of its own, the one that brings in most first
  // income beside last year's, in percent, in the currency that brings in most
  const rpChange = (r, was) => { const c = rpMain(r.income) || rpMain((was || {}).income), a = (r.income || {})[c] || 0, b = ((was || {}).income || {})[c] || 0; if (!(b > 0)) return ''; const p = Math.round((a / b - 1) * 100);
    return '<span class="rpch ' + (p < 0 ? 'down' : 'up') + '" title="' + esc(rpMoney(was.income)) + '">' + (p > 0 ? '+' : '') + n(p) + '%</span>'; };
  const rpSays = { income: r => rpLines(r.income), occupancy: r => r.open ? Math.round(r.nights / r.open * 100) + '%' : '', rate: r => rpLines(r.rate, r.income), nights: r => n(r.nights), stays: r => n(r.stays) };      // safe for HTML
  const rpHead = (r, at) => { const go = (ym, label, name) => '<a class="rpgo" data-keep href="' + esc(at(ym)) + '" aria-label="' + esc(label) + '" title="' + esc(rpMonth(ym)) + '">' + icon(name) + '</a>';
    return '<p class="rphead">' + go(r.prev, Tx('SayTheMonthBefore', "The month before"), 'chevron-left') + '<b>' + esc(rpMonth(r.ym)) + '</b>' + go(r.next, Tx('SayTheMonthAfter', "The month after"), 'chevron-right') + (r.over ? '' : '<small>' + Hx('SayNotOverYetLastYearIsWhatWasBookedByThisDay94wh', "Not over yet. Last year is what was booked by this day.") + '</small>') + '</p>'; };
  // the figures of the month, each with last year's beside it
  const rpCards = r => '<ul class="rpcards">' + menuChoices('ReportFigures').filter(e => rpSays[e.key]).map(e => { const was = rpSays[e.key](r.was);
    return '<li title="' + esc(e.about || '') + '"><small>' + esc(e.name) + '</small><b>' + (rpSays[e.key](r.total) || '0') + '</b><small>' + [e.key === 'income' ? rpChange(r.total, r.was) : '', r.was.stays && was ? Hx('SayLastYear2hi4', "last year {}", was.replace(/<br>/g, ' + ')) : ''].filter(Boolean).join(' · ') + '</small></li>'; }).join('') + '</ul>';
  // a table: the first column says what a line is, the rest are the figures at least one line has
  const rpTable = (first, rows, name) => { const cell = (e, r) => e.key === 'change' ? rpChange(r, r.was) : rpSays[e.key] ? rpSays[e.key](r) : '', cols = menuChoices('ReportFigures').filter(e => rows.some(r => cell(e, r)));
    return !rows.length ? '<p class="hint pad">' + Hx('SayNoStaysThisMonth4t3k', "No stays this month.") + '</p>' : '<div class="rpwrap"><table class="rptable"><thead><tr><th scope="col">' + esc(first) + '</th>' + cols.map(e => '<th scope="col" title="' + esc(e.about || '') + '">' + esc(e.name) + '</th>').join('') + '</tr></thead><tbody>'
      + rows.map(r => '<tr><th scope="row">' + name(r) + '</th>' + cols.map(e => '<td>' + cell(e, r) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'; };
  const rpHome = h => '<button type="button" data-pfone="' + esc(h.h) + '">' + esc(h.name || h.t) + '</button>', rpOwner = r => r.owners && r.owners.length ? r.owners.map(o => '<a href="' + esc(appOn('owners', '@' + o.h, { month: rpAt() })) + '">' + esc(o.name) + '</a>').join(', ') : esc(Tx('SayNoOwnerNamed', "No owner named"));
  const rpNot = (view, r) => pfNot(APP_VIEWS[view], view, r, Tx('SayWhatAListingBringsInIsShownToWhoeverMadeTheC3590', "What {a listing} brings in is shown to whoever made the {connection} that brings it in, and to whoever runs {a space} it is shared with."));
  views.hostreports = async () => {
    document.title = W('HostReports') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/hostreports?month=' + rpAt() + '&view=' + encodeURIComponent(rpAsked('view'))), not = rpNot('hostreports', r); if (not) return not;
    const ways = menuChoices('ReportViews'), at = (month, view = r.view) => appOn('hostreports', '', { month, view: view === (ways[0] || {}).key ? '' : view });
    const name = { homes: rpHome, channels: x => esc(x.name || Tx('SayNoChannelNamed', "No {channel} named")), owners: rpOwner, months: x => '<a data-keep href="' + esc(at(x.key, 'homes')) + '">' + esc(rpMonth(x.key)) + '</a>' }[r.view];
    return appHead('HostReports', '<span class="pfchips" role="group" aria-label="' + esc(W('ReportViews')) + '">' + ways.map(e => '<a data-keep class="pfchip' + (e.key === r.view ? ' on" aria-current="page"' : '"') + ' href="' + esc(at(rpAt(), e.key)) + '">' + esc(e.name) + '</a>').join('') + '</span>')
      + '<div class="pf rp">' + rpHead(r, at) + rpCards(r) + rpTable((ways.find(e => e.key === r.view) || {}).name || '', r.rows, name) + '</div>';
  };
