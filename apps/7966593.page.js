  /* Owners (apps/7966593.js), a tab of Financials: every homeowner with their homes and the month; and one of them, their month stay by stay, to print or to keep as a PDF. It draws a month as Monthly Report does
     (apps/7966592.page.js, which comes with it). */
  views.owners = async arg => {
    document.title = W('Owners') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const who = onOf(arg).entity, r = await get('/api/owners?month=' + rpAt() + (who ? '&owner=' + encodeURIComponent(who) : ''));
    const not = pfNot('Owners', 'owners', r, Tx('SayWhatAListingBringsInIsShownToWhoeverMadeTheC3590', "What {a listing} brings in is shown to whoever made the {connection} that brings it in, and to whoever runs {a space} it is shared with.")); if (not) return not;
    if (r.gone) return appHead('Owners') + empty(Tx('SayNoHomesOfThisOwnerHere', "No homes of this owner here"), '');
    const at = (on, month) => appOn('owners', on, { month });
    if (!r.owner) return appHead('Owners') + '<div class="pf rp">' + rpHead(r, ym => at('', ym)) + rpCards(r) + rpTable(W('Owners'), r, x => x.owners.map(o => '<a data-keep href="' + esc(at('@' + o.h, rpAt())) + '">' + esc(o.name) + '</a>').join(', ') + '<small>' + (x.homes === 1 ? Hx('Say1Home9e75', "1 home") : Hx('SayHomes9t0m', "{} homes", n(x.homes))) + '</small>')
      + (r.without ? '<p class="hint pad">' + (r.without === 1 ? Hx('Say1HomeNamesNoOwnerInYourPMS1wbn', "1 home names no owner in your {PMS}") : Hx('SayHomesNameNoOwnerInYourPMS6ulu', "{} homes name no owner in your {PMS}", n(r.without))) + '</p>' : '') + '</div>';
    const cells = { dates: x => esc(pfDay(x.in) + ' – ' + pfDay(x.out)), guest: x => '<button type="button" data-pfbook="' + esc(x.h) + '">' + esc(x.guest) + '</button><small>' + esc(x.ch) + '</small>', home: x => esc(x.home.t), nights: x => x.nights === x.of ? n(x.nights) : Hx('SayOf0d97', "{} of {}", n(x.nights), n(x.of)),
      income: x => esc(rpCur(x.income, x.cur)), clean: x => esc(rpCur(x.clean, x.cur)), tax: x => esc(rpCur(x.tax, x.cur)) }, cols = menuChoices('OwnerColumns').filter(e => cells[e.key] && (e.key !== 'home' || r.homes.length > 1));
    return appHead('Owners', '<button type="button" class="btn small line" data-owprint>' + icon('print') + ' ' + Hx('SayPrintOrKeepAsAPDF7e6i', "Print or keep as a PDF") + '</button>')
      + '<div class="pf rp ow">' + rpHead(r, ym => at('@' + r.owner.h, ym)) + '<p class="owwho"><b>' + esc(r.owner.name) + '</b><a data-keep href="' + esc(at('', rpAt())) + '">' + Hx('SayAllOwners', "All owners") + '</a><span>' + r.homes.map(h => '<button type="button" data-pfone="' + esc(h.h) + '">' + esc(h.t) + '</button>').join(', ') + '</span></p>' + rpCards(r)
      + (r.lines.length ? '<div class="rpwrap"><table class="rptable"><thead><tr>' + cols.map(e => '<th scope="col" class="ow-' + e.key + '" title="' + esc(e.about || '') + '">' + esc(e.name) + '</th>').join('') + '</tr></thead><tbody>' + r.lines.map(x => '<tr>' + cols.map(e => '<td class="ow-' + e.key + '" data-l="' + esc(e.name) + '">' + cells[e.key](x) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '<p class="hint pad">' + Hx('SayNoStaysThisMonth4t3k', "No stays this month.") + '</p>') + '</div>';
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-owprint]')) window.print(); });
