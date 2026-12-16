  /* Payroll (Shervin, 14 December 2026, 4:37 and 4:44 pm; apps/7687070.js). It opens on the member's own payroll (16 December
     2026, 4:29 am: "the payroll history. It would basically be the first thing they see ... the last 5 payrolls ... they would
     see the total payroll payout, and then they can click to expand upon that and see the breakdown of that payout"): their
     payroll history, five payrolls a page, each opening to what made it up, and under it their Reimbursements, with the plus
     that adds one (apps/7687070.page.reimburse.js). Whoever runs the project also has its payroll, period by period (each
     added by hand, or by a loop that references @PayrollNextPeriod), its team members (their rate and rent), and the tasks it
     is made of, totalled by person or by task group. */
  const pr = { tab: 'mine', by: 'person' };
  const prDay = d => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); };
  const prSpan = p => { const [a, b] = [prDay(p.start), prDay(p.end)]; return a.replace(/,? \d{4}$/, '') + ' – ' + b; };
  const prMoney = bag => { const e = Object.entries(bag || {}).filter(([, v]) => v); return e.length ? e.map(([c, v]) => esc(gbMoney(v, c))).join('<br>') : '<span class="dim">–</span>'; };
  const prUrl = (r, more = {}) => { const a = new URLSearchParams(); if (r.project) a.set('project', r.project.handle); if (pr.tab && pr.tab !== 'mine' && !('tab' in more)) a.set('tab', pr.tab); for (const [k, v] of Object.entries(more)) if (v && !(k === 'tab' && v === 'mine')) a.set(k, v); const qs = a.toString(); return urlOf('payroll') + (qs ? '?' + qs : ''); };
  const PR_FREQ = () => ({ weekly: Tx('SayEveryWeek', "Every week"), biweekly: Tx('SayEveryTwoWeeks', "Every two weeks"), semimonthly: Tx('SayTwiceAMonth', "Twice a month"), monthly: Tx('SayOnceAMonth', "Once a month") });
  views.payroll = async () => {
    document.title = W('Payroll') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const at = new URLSearchParams(location.search);
    pr.tab = at.get('tab') || 'mine';
    if (pr.tab === 'mine') return prMineView(at);
    const ask = new URLSearchParams(); for (const k of ['project', 'start']) if (at.get(k)) ask.set(k, at.get(k));
    const r = await get('/api/payroll' + (ask.toString() ? '?' + ask : ''));
    if (!r || !r.ok) return appHead('Payroll') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (r.preparing) { setTimeout(() => { if (route()[0] === 'payroll') render(); }, 5000); return appHead('Payroll') + '<p class="pad dim">' + Hx('SayPayrollIsBeingPreparedTryAgainInAMinute5aza', "Payroll is being prepared. Try again in a minute") + '</p>'; }
    if (r.none) return appHead('Payroll') + empty(Tx('SayNoProjectYouRunYet', "No project you run yet"), Tx('SayAPayrollBelongsToAProjectMakeOneInProjectsAd9vt6', "A payroll belongs to a project. Make one in Projects, add its people and share its connections with it, and its payroll is here."));
    if (r.reading) setTimeout(() => { if (route()[0] === 'payroll') render(); }, 5000);
    const head = (r.projects.length > 6 ? '<label class="prpick prps"><span>' + Hx('SayProject', "Project") + '</span><select data-prproj>' + r.projects.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.project.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>'
      : r.projects.length > 1 ? '<p class="pfchips prps" role="group" aria-label="' + Hx('SayProject', "Project") + '">' + r.projects.map(x => '<a data-keep class="pfchip' + (x.handle === r.project.handle ? ' on' : '') + '" href="' + esc(prUrl({ project: x }, { tab: pr.tab })) + '"' + (x.handle === r.project.handle ? ' aria-pressed="true"' : '') + '>' + esc(x.name) + '</a>').join('') + '</p>' : '')
      + '<div class="prtop"><h2>' + esc(r.project.name) + '</h2><span class="dim">' + (r.currency ? esc(r.currency.name) + ' (' + esc(r.currency.code) + ')' : Hx('SayNoCurrencySetChooseOneIn5vuj', "No currency set: choose one in {}", '<a class="at" href="' + urlOf('workspaces') + '">' + esc(W('Workspaces')) + '</a>')) + '</span></div>';
    const tab = (v, label) => '<a href="#" role="tab" data-prtab="' + v + '"' + (pr.tab === v ? ' aria-current="page"' : '') + '><span>' + esc(label) + '</span></a>';
    const bar = prTabs();
    const body = pr.tab === 'team' ? prTeam(r) : pr.tab === 'tasks' ? prTasks(r) : prPayroll(r);
    return appHead('Payroll') + '<div class="pf pr" data-prproject="' + esc(r.project.handle) + '">' + head + bar + (r.reading ? '<p class="pad dim">' + Hx('SayReadingYourTeamFromYourConnections37aq', "Reading your team from your connections…") + '</p>' : '') + body + '</div>';
  };
  // the tabs of whoever runs the project: their own payroll first, then the project's
  function prTabs() {
    const tab = (v, label) => '<a href="#" role="tab" data-prtab="' + v + '"' + (pr.tab === v ? ' aria-current="page"' : '') + '><span>' + esc(label) + '</span></a>';
    return '<div class="tabs rttabs" role="tablist">' + tab('mine', Tx('SayMyPayroll', "My payroll")) + tab('payroll', Tx('SayTeamPayroll', "Team payroll")) + tab('team', Tx('SayTeamMembers', "Team members")) + tab('tasks', Tx('SayTasks', "Tasks")) + '</div>';
  }
  // The member's own payroll: the history, then the reimbursements
  async function prMineView(at) {
    const ask = new URLSearchParams({ view: 'mine' }); for (const k of ['project', 'page']) if (at.get(k)) ask.set(k, at.get(k));
    const r = await get('/api/payroll?' + ask);
    if (!r || !r.ok) return appHead('Payroll') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (r.preparing) { setTimeout(() => { if (route()[0] === 'payroll') render(); }, 5000); return appHead('Payroll') + '<p class="pad dim">' + Hx('SayPayrollIsBeingPreparedTryAgainInAMinute5aza', "Payroll is being prepared. Try again in a minute") + '</p>'; }
    if (r.none) return appHead('Payroll') + empty(Tx('SayNoPayrollOfYoursYet', "No payroll of yours yet"), Tx('SayYourPayrollIsHereOnceYouAreOneOfThePeopleOfA3qox', "Your payroll is here once you are one of the people of a project whose payroll is set. Ask whoever runs your team to add you to it in Projects."));
    const head = (r.projects.length > 6 ? '<label class="prpick prps"><span>' + Hx('SayProject', "Project") + '</span><select data-prproj>' + r.projects.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.project.handle ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>'
      : r.projects.length > 1 ? '<p class="pfchips prps" role="group" aria-label="' + Hx('SayProject', "Project") + '">' + r.projects.map(x => '<a data-keep class="pfchip' + (x.handle === r.project.handle ? ' on' : '') + '" href="' + esc(prUrl({ project: x })) + '"' + (x.handle === r.project.handle ? ' aria-pressed="true"' : '') + '>' + esc(x.name) + '</a>').join('') + '</p>' : '')
      + '<div class="prtop"><h2>' + esc(r.project.name) + '</h2><span class="dim">' + (r.currency ? esc(r.currency.name) + ' (' + esc(r.currency.code) + ')' : '') + (r.settings.saved ? (r.currency ? ' · ' : '') + esc(PR_FREQ()[r.settings.freq] || '') : '') + '</span></div>';
    if (ex.open || at.get('add') === '1') setTimeout(() => { if (r.canAdd && $('prrbform')) exOpen(r.project.handle); }, 0);
    return appHead('Payroll') + '<div class="pf pr prme" data-prproject="' + esc(r.project.handle) + '">' + head + (r.runs ? prTabs() : '') + prHistory(r) + prReimb(r) + '</div>';
  }
  function prHistory(r) {
    const title = '<div class="prsec"><h3>' + Hx('SayPayrollHistory', "Payroll history") + '</h3>' + (r.total && r.person ? '<small class="dim">' + Hx('SayPayrolls3x77', "{} payrolls", n(r.total)) + '</small>' : '') + '</div>';
    if (!r.person) return '<section class="prbox">' + title + '<p class="pad dim">' + Hx('SayYouAreNotOneOfThisProjectsPeopleSoItsPayroll8nhw', "You are not one of this project's people, so its payroll pays you nothing. Its people are added in {}.", '<a class="at" href="' + urlOf('workspaces') + '">' + esc(W('Workspaces')) + '</a>') + '</p></section>';
    if (!r.settings.saved) return '<section class="prbox">' + title + '<p class="pad dim">' + Hx('SayThisProjectsPayrollIsNotSetYet2me3', "This project's payroll is not set yet.") + '</p></section>';
    if (!r.history.length) return '<section class="prbox">' + title + '<p class="pad dim">' + Hx('SayNoPayrollHasBeenMadeYetEachOneIsListedHereOn2ddn', "No payroll has been made yet: each one is listed here once it begins.") + '</p></section>';
    const go = (k, label, ic, on) => on ? '<a data-keep class="btn small line" href="' + esc(prUrl(r, { page: k || '' })) + '">' + (ic === 'chevron-left' ? icon(ic) + ' ' + esc(label) : esc(label) + ' ' + icon(ic)) + '</a>' : '<span></span>';
    const pager = r.pages > 1 ? '<div class="prpager">' + go(r.page - 1, Tx('SayNewer', "Newer"), 'chevron-left', r.page > 0) + '<span class="dim">' + Hx('SayPageOf3lh9', "Page {} of {}", r.page + 1, r.pages) + '</span>' + go(r.page + 1, Tx('SayOlder', "Older"), 'chevron-right', r.page < r.pages - 1) + '</div>' : '';
    return '<section class="prbox">' + title + '<ul class="prhl">' + r.history.map(h => prHistRow(r, h)).join('') + '</ul>' + pager + '</section>';
  }
  function prHistRow(r, h) {
    const b = h.breakdown, when = [h.current ? Tx('SayInProgress', "In progress") : '', h.pay ? Tx('SayPayDay3dol', "pay day {}", prDay(h.pay)) : ''].filter(Boolean).join(' · ');
    const brief = [b.hours ? Tx('SayH37at', "{} h", b.hours) : '', b.fixed.count === 1 ? Tx('Say1Task5avy', "1 task") : b.fixed.count ? Tx('SayTasks3pk6', "{} tasks", n(b.fixed.count)) : '', b.reimbursed.count === 1 ? Tx('Say1Reimbursement6jwx', "1 reimbursement") : b.reimbursed.count ? Tx('SayReimbursements8lbn', "{} reimbursements", n(b.reimbursed.count)) : ''].filter(Boolean).join(' · ');
    return '<li class="prh' + (h.current ? ' prnow' : '') + '"><button type="button" class="prhrow" aria-expanded="false">' + icon('chevron-right')
      + '<span class="prhwhen"><b>' + esc(prSpan(h)) + '</b><small class="dim">' + esc([when, brief].filter(Boolean).join(' · ')) + '</small></span><b class="prhnet">' + prMoney(h.net) + '</b></button>'
      + '<div class="prhmore" hidden>' + prParts(r, h) + prLinesOf(r, { tasks: h.lines.tasks, expenses: h.lines.reimbursements, adjustments: h.lines.adjustments, rent: h.lines.rent }, true)
      + (h.hashtag ? '<p class="prhpost"><a href="/' + esc(h.hashtag) + '">#' + esc(h.hashtag) + '</a></p>' : '') + '</div></li>';
  }
  // what a payroll paid, in parts: the hours and what they paid, the tasks with a fixed payout, the reimbursements, the adjustments, the rent, and the total
  function prParts(r, h) {
    const b = h.breakdown, cur = r.currency && r.currency.code, tile = (label, value, note) => '<div><small>' + esc(label) + '</small><b>' + value + '</b>' + (note ? '<small class="dim">' + note + '</small>' : '') + '</div>';
    const parts = [tile(Tx('SayHours', "Hours"), b.hours ? esc(Tx('SayH37at', "{} h", b.hours)) : '–', [Object.keys(b.hourly).length ? prMoney(b.hourly) : '', h.rate !== null && h.rate !== undefined && cur ? esc(Tx('SayAtAnHour1zfh', "at {} an hour", gbMoney(h.rate, cur))) : '', b.unpriced ? esc(Tx('SayHWithNoRate0lh2', "{} h with no rate", b.unpriced)) : ''].filter(Boolean).join(' · ')),
      tile(Tx('SayTasksWithAFixedPayout', "Tasks with a fixed payout"), n(b.fixed.count), b.fixed.count ? prMoney(b.fixed.paid) : ''),
      tile(Tx('SayReimbursements', "Reimbursements"), n(b.reimbursed.count), b.reimbursed.count ? prMoney(b.reimbursed.paid) : '')];
    if (b.adjusted.count) parts.push(tile(Tx('SayAdjustments', "Adjustments"), n(b.adjusted.count), prMoney(b.adjusted.paid)));
    if (b.rent) parts.push(tile(Tx('SayRent', "Rent"), '−' + esc(gbMoney(b.rent, cur)), ''));
    parts.push(tile(Tx('SayTotal', "Total"), prMoney(h.net), ''));
    return '<div class="prparts">' + parts.join('') + '</div>';
  }
  // every line of a payroll for one person: its tasks, reimbursements, adjustments and rent (`dated`: with the day of each)
  function prLinesOf(r, s, dated) {
    const day = t => dated && t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
    const out = s.tasks.map(t => '<li><a href="/' + esc(t.hashtag) + '">' + esc(t.title) + '</a><span class="dim">' + esc([day(t.finished), t.custom ? Tx('SayH37at', "{} h", t.hours) + (t.amount === null ? ' · ' + Tx('SayNoRate0i0u', "no rate") : '') : t.split > 1 ? Tx('SaySharedBy7qrk', "shared by {}", n(t.split)) : ''].filter(Boolean).join(' · ')) + '</span><b>' + (t.amount === null ? '–' : esc(gbMoney(t.amount, t.cur))) + '</b></li>');
    for (const x of s.expenses) out.push('<li><a href="/' + esc(x.hashtag) + '">' + esc(x.note) + '</a><span class="dim">' + esc([day(x.time), Tx('SayReimbursement9erj', "reimbursement")].filter(Boolean).join(' · ')) + '</span><b>' + esc(gbMoney(x.amount, x.cur)) + '</b></li>');
    for (const x of s.adjustments) out.push('<li><a href="/' + esc(x.hashtag) + '">' + esc(x.note) + '</a><span class="dim">' + esc([day(x.time), Tx('SayAdjustment8t6n', "adjustment")].filter(Boolean).join(' · ')) + '</span><b>' + esc(gbMoney(x.amount, x.cur)) + '</b></li>');
    if (s.rent) out.push('<li><span>' + Hx('SayRent', "Rent") + '</span><span></span><b>−' + esc(gbMoney(s.rent, r.currency && r.currency.code)) + '</b></li>');
    return out.length ? '<ul class="prlines">' + out.join('') + '</ul>' : '<p class="dim">' + Hx('SayNothingInThisPeriod8iox', "Nothing in this period.") + '</p>';
  }
  // the member's reimbursements in this project, and the plus that adds one
  function prReimb(r) {
    const head = '<div class="prsec"><h3>' + Hx('SayReimbursements', "Reimbursements") + '</h3>' + (r.canAdd ? '<button type="button" class="btn small prplus" data-prplus="' + esc(r.project.handle) + '" aria-label="' + Hx('SayAddAReimbursement', "Add a reimbursement") + '" title="' + Hx('SayAddAReimbursement', "Add a reimbursement") + '">' + icon('plus') + '</button>' : '') + '</div>';
    const list = r.reimbursements.length ? '<ul class="exmine">' + r.reimbursements.map(x => '<li><a href="/' + esc(x.hashtag) + '"><span class="ext"><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>'
        + esc([x.place, tmStamp(x.time), x.period ? Tx('SayInThePayroll06yx', "in the {} payroll", prSpan(x.period)) : '', x.by ? Tx('SayAddedBy8px7', "added by {}", x.by.name || x.by.handle) : ''].filter(Boolean).join(' · ')) + '</small></span>'
        + '<span class="exa">' + (x.amount !== null ? esc(x.currency ? gbMoney(x.amount, x.currency) : String(x.amount)) : '') + '</span></a></li>').join('') + '</ul>'
      : '<p class="pad dim">' + (r.canAdd ? Hx('SayNoReimbursementYetPressToAddOneWithAPhotoOfT9hiw', "No reimbursement yet. Press + to add one, with a photo of the receipt.") : r.currency ? Hx('SayNoReimbursementYet8qbn', "No reimbursement yet.") : Hx('SayAReimbursementIsAddedInTheProjectsCurrencyAs40n8', "A reimbursement is added in the project's currency: ask whoever runs it to set one in Projects.")) + '</p>';
    return '<section class="prbox ex">' + head + '<div class="prrbbox" id="prrbform" hidden></div>' + list + '</section>';
  }
  function prPeriodBar(r, tabKey) {
    const p = r.period, freq = PR_FREQ()[r.settings.freq] || '';
    const go = (start, label, ic) => '<a data-keep class="btn small line" href="' + esc(prUrl(r, { start, tab: tabKey })) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(ic) + '</a>';
    return '<div class="prper">' + go(p.before, Tx('SayEarlierPeriod', "Earlier period"), 'chevron-left')
      + '<div class="prpt"><b>' + esc(prSpan(p)) + '</b><small class="dim">' + esc(freq) + (p.pay ? ' · ' + Hx('SayPaidOn0qd6', "paid on {}", esc(prDay(p.pay))) : '') + (p.current ? ' · ' + Hx('SayNow3bn6', "now") : '') + '</small></div>'
      + go(p.after, Tx('SayLaterPeriod', "Later period"), 'chevron-right') + (p.current ? '' : '<a data-keep class="pfchip" href="' + esc(prUrl(r, { tab: tabKey })) + '">' + Hx('SayCurrentPeriod', "Current period") + '</a>') + '</div>';
  }
  function prPayroll(r) {
    const p = r.period, people = new Map(r.people.map(x => [x.handle, x])), set = r.settings;
    const state = p.added ? '<p class="prstate ok">' + icon('circle-check') + '<span>' + Hx('SayAddedAs7b2t', "Added as {}", '<a href="/' + esc(p.hashtag) + '">#' + esc(p.hashtag) + '</a>') + '</span></p>'
      : set.saved ? '<p class="prstate">' + icon('circle-info') + '<span>' + Hx('SayThisIsAPreviewAddThisPayrollToAddReimburseme66sx', "This is a preview. Add this payroll to add reimbursements and adjustments to it.") + '</span><button type="button" class="btn small" data-pradd="' + esc(p.start) + '">' + Hx('SayAddThisPayroll', "Add this payroll") + '</button></p>'
      : '<p class="prstate">' + icon('circle-info') + '<span>' + Hx('SayShownTwiceAMonthPaidOnThe22ndAndThe7thSaveTh6xjg', "Shown twice a month, paid on the 22nd and the 7th. Save the settings below to keep them and add each payroll.") + '</span></p>';
    const totals = '<div class="prtot">' + (Object.keys(r.totals).length ? Object.entries(r.totals).map(([c, v]) => '<div><b>' + esc(gbMoney(v, c)) + '</b><small>' + Hx('SayToPayIn33te', "to pay in {}", esc(c)) + '</small></div>').join('') : '<div><b>' + esc(gbMoney(0, (r.currency && r.currency.code) || 'CAD')) + '</b><small>' + Hx('SayNothingToPayYet1ff9', "nothing to pay yet") + '</small></div>')
      + '<div><b>' + n(r.sheet.filter(s => Object.values(s.net).some(v => v)).length) + '</b><small>' + Hx('SayOfPeoplePaid16av', "of {} people paid", n(r.people.length)) + '</small></div><div><b>' + n(r.tasks.length) + '</b><small>' + Hx('SayTasks1h66', "tasks") + '</small></div></div>';
    const lines = s => prLinesOf(r, s, false);
    const extra = s => { const t = {}; for (const x of [...s.expenses, ...s.adjustments]) t[x.cur] = (t[x.cur] || 0) + x.amount; return t; };
    const rows = r.sheet.length ? '<div class="pftable prsheet"><table><thead><tr><th scope="col">' + Hx('SayPerson', "Person") + '</th><th scope="col" class="num">' + Hx('SayTasks', "Tasks") + '</th><th scope="col" class="num">' + Hx('SayHours', "Hours") + '</th><th scope="col" class="num">' + Hx('SayReimbursementsAndAdjustments', "Reimbursements and adjustments") + '</th><th scope="col" class="num">' + Hx('SayRent', "Rent") + '</th><th scope="col" class="num">' + Hx('SayToPay', "To pay") + '</th></tr></thead><tbody>'
      + r.sheet.map(s => { const who = people.get(s.handle) || { name: s.handle };
        return '<tr class="prrow" data-prperson="' + esc(s.handle) + '"><th scope="row"><button type="button" class="prwho" aria-expanded="false">' + icon('chevron-right') + '<span>' + esc(who.name) + '</span></button><small class="dim">' + (who.kind === 'team' ? Hx('SayTeamUser', "Team user") : who.role === 'admin' || who.role === 'maker' ? Hx('SayAdministrator', "Administrator") : Hx('SayMember', "Member")) + '</small></th>'
          + '<td class="num">' + n(s.tasks.filter(t => !t.custom).length) + '</td><td class="num">' + (s.hours ? s.hours : '<span class="dim">–</span>') + (s.unpriced ? ' <small class="bad" title="' + Hx('SayHoursWithNoHourlyRateSetOneInTeamMembers3zxq', "Hours with no hourly rate: set one in Team members") + '">' + icon('circle-info') + '</small>' : '') + '</td>'
          + '<td class="num">' + prMoney(extra(s)) + '</td><td class="num">' + (s.rent ? '−' + esc(gbMoney(s.rent, r.currency && r.currency.code)) : '<span class="dim">–</span>') + '</td><td class="num"><b>' + prMoney(s.net) + '</b></td></tr>'
          + '<tr class="prmore" hidden><td colspan="6">' + lines(s) + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<p class="pad dim">' + Hx('SayNoOneIsInThisProjectYetAddItsPeopleIn3ep4', "No one is in this project yet. Add its people in {}.", '<a class="at" href="' + urlOf('workspaces') + '">' + esc(W('Workspaces')) + '</a>') + '</p>';
    const item = p.added && r.people.length ? '<form class="pradd" data-pritem="' + esc(p.hashtag) + '" autocomplete="off"><h3>' + Hx('SayAddAReimbursementOrAnAdjustment', "Add a reimbursement or an adjustment") + '</h3>'
      + '<select name="person" required aria-label="' + Hx('SayPerson', "Person") + '"><option value="">' + Hx('SayWho1hsk', "Who…") + '</option>' + r.people.map(x => '<option value="' + esc(x.handle) + '">' + esc(x.name) + '</option>').join('') + '</select>'
      + '<select name="kind" aria-label="' + Hx('SayKind', "Kind") + '"><option value="expense">' + Hx('SayReimbursement', "Reimbursement") + '</option><option value="adjustment">' + Hx('SayAdjustment', "Adjustment") + '</option></select>'
      + '<input name="amount" required inputmode="decimal" placeholder="' + Hx('SayAmountIn894i', "Amount in {}", esc((r.currency && r.currency.code) || '')) + '" aria-label="' + Hx('SayAmount', "Amount") + '"><input name="note" maxlength="120" placeholder="' + Hx('SayWhatItIsFor', "What it is for") + '" aria-label="' + Hx('SayWhatItIsFor', "What it is for") + '"><button class="btn small">' + Hx('SayAdd', "Add") + '</button>'
      + '<p class="hint">' + Hx('SayAnAdjustmentCanBeNegativeToTakeAnAmountOff1h7i', "An adjustment can be negative, to take an amount off.") + '</p></form>' : '';
    const freq = PR_FREQ(), weeks = set.freq === 'weekly' || set.freq === 'biweekly';
    const settings = '<details class="prsettings"' + (set.saved ? '' : ' open') + '><summary>' + icon('gear') + Hx('SayPayrollSettings', "Payroll settings") + (set.saved ? ' <small class="dim">' + esc(freq[set.freq]) + '</small>' : '') + '</summary>'
      + '<form data-prsettings autocomplete="off"><label><span>' + Hx('SayHowOften', "How often") + '</span><select name="freq">' + Object.entries(freq).map(([k, v]) => '<option value="' + k + '"' + (set.freq === k ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select></label>'
      + '<label data-prfor="semimonthly"' + (set.freq === 'semimonthly' ? '' : ' hidden') + '><span>' + Hx('SayThe1stTo15thIsPaidOnThe1v63', "The 1st to 15th is paid on the") + '</span><input name="pay0" type="number" min="16" max="31" value="' + esc(set.freq === 'semimonthly' ? set.pay[0] : 22) + '"></label>'
      + '<label data-prfor="semimonthly"' + (set.freq === 'semimonthly' ? '' : ' hidden') + '><span>' + Hx('SayThe16thToTheEndIsPaidOnTheNextMonths7pai', "The 16th to the end is paid on the next month's") + '</span><input name="pay1" type="number" min="1" max="28" value="' + esc(set.freq === 'semimonthly' ? set.pay[1] : 7) + '"></label>'
      + '<label data-prfor="monthly"' + (set.freq === 'monthly' ? '' : ' hidden') + '><span>' + Hx('SayAMonthIsPaidOnTheNextMonths5tgv', "A month is paid on the next month's") + '</span><input name="paym" type="number" min="1" max="28" value="' + esc(set.freq === 'monthly' ? set.pay[0] : 7) + '"></label>'
      + '<label data-prfor="weeks"' + (weeks ? '' : ' hidden') + '><span>' + Hx('SayPaidThisManyDaysAfterAPeriodEnds', "Paid this many days after a period ends") + '</span><input name="payw" type="number" min="0" max="30" value="' + esc(weeks ? set.pay[0] : 7) + '"></label>'
      + '<label data-prfor="weeks"' + (weeks ? '' : ' hidden') + '><span>' + Hx('SayAPeriodStartsOn', "A period starts on") + '</span><input name="anchor" type="date" value="' + esc(set.anchor || '') + '"></label>'
      + '<label class="wide"><span>' + Hx('SayNotes', "Notes") + '</span><textarea name="notes" rows="2" maxlength="2000" placeholder="' + Hx('SayAnythingYourPayrollNeedsSaidOfIt', "Anything your payroll needs said of it") + '">' + esc(set.notes) + '</textarea></label>'
      + '<div class="wide"><button class="btn small">' + Hx('SaySave', "Save") + '</button></div></form>'
      + '<p class="hint">' + Hx('SayAPeriodIsAddedByHandOrByALoopThatReferencesI1q4n', "A period is added by hand, or by a loop that references {}: it adds each period once it has begun.", '<a class="at" href="/@PayrollNextPeriod">@PayrollNextPeriod</a>') + '</p></details>';
    return prPeriodBar(r, 'payroll') + state + totals + rows + item + settings;
  }
  function prTeam(r) {
    const cur = (r.currency && r.currency.code) || '';
    const rows = r.people.map(x => '<tr><th scope="row"><a href="/@' + esc(x.handle) + '">' + esc(x.name) + '</a>' + (x.job ? '<small class="dim">' + esc(x.job) + '</small>' : '') + '</th>'
      + '<td>' + (x.kind === 'team' ? Hx('SayTeamUser', "Team user") + (x.via && x.via.length ? ' <small class="dim">' + esc(x.via.map(v => '@' + v).join(', ')) + '</small>' : '') : x.role === 'maker' ? Hx('SayMadeIt', "Made it") : x.role === 'admin' ? Hx('SayAdministrator', "Administrator") : Hx('SayMember', "Member")) + '</td>'
      + '<td><input class="prnum" data-prrate="' + esc(x.handle) + '" inputmode="decimal" value="' + (x.rate === null ? '' : esc(x.rate)) + '" placeholder="–" aria-label="' + Hx('SayHourlyRateOf52p4', "Hourly rate of {}", esc(x.name)) + '"></td>'
      + '<td><input class="prnum" data-prrent="' + esc(x.handle) + '" inputmode="decimal" value="' + (x.rent === null ? '' : esc(x.rent)) + '" placeholder="–" aria-label="' + Hx('SayRentOf967u', "Rent of {}", esc(x.name)) + '"></td></tr>').join('');
    return (r.people.length ? '<div class="pftable prteam"><table><thead><tr><th scope="col">' + Hx('SayPerson', "Person") + '</th><th scope="col">' + Hx('SayIn', "In") + '</th><th scope="col">' + Hx('SayHourlyRate', "Hourly rate") + (cur ? ' (' + esc(cur) + ')' : '') + '</th><th scope="col">' + Hx('SayRentEachPayroll', "Rent each payroll") + (cur ? ' (' + esc(cur) + ')' : '') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<p class="pad dim">' + Hx('SayNoOneIsInThisProjectYet2wr0', "No one is in this project yet.") + '</p>')
      + '<p class="hint pad">' + Hx('SayTheRatePaysTheTimeLoggedOnTasksWithNoFixedPa2m63', "The rate pays the time logged on tasks with no fixed payout; the rent is taken off every payroll. A change is saved when you leave the box. Members and team users are added in {}.", '<a class="at" href="' + urlOf('workspaces') + '">' + esc(W('Workspaces')) + '</a>') + '</p>';
  }
  function prTasks(r) {
    const people = new Map(r.people.map(x => [x.handle, x])), chip = (v, label) => '<button type="button" class="pfchip' + (pr.by === v ? ' on' : '') + '" data-prby="' + v + '"' + (pr.by === v ? ' aria-pressed="true"' : '') + '>' + esc(label) + '</button>';
    const periods = r.periods.length ? '<label class="prpick"><span>' + Hx('SayPayroll', "Payroll") + '</span><select data-prperiod>' + (r.periods.some(x => x.start === r.period.start) ? '' : '<option value="' + esc(r.period.start) + '" selected>' + esc(prSpan(r.period)) + ' (' + Hx('SayNotAdded44ls', "not added") + ')</option>')
      + r.periods.map(x => '<option value="' + esc(x.start) + '"' + (x.start === r.period.start ? ' selected' : '') + '>' + esc(prSpan(x)) + '</option>').join('') + '</select></label>' : '';
    const bar = prPeriodBar(r, 'tasks') + '<div class="pfrow prby">' + periods + chip('person', Tx('SayByPerson', "By person")) + chip('group', Tx('SayByTaskGroup', "By task group")) + '</div>';
    if (!r.tasks.length) return bar + '<p class="pad dim">' + Hx('SayNoTaskOfThisProjectsPeopleWasFinishedOrLogge0rah', "No task of this project's people was finished or logged in this period.") + '</p>';
    const groups = new Map(), add = (key, label, t, cur, v) => { const g = groups.get(key) || { label, tasks: [], total: {} }; if (!g.tasks.includes(t)) g.tasks.push(t); if (cur && v) g.total[cur] = Math.round(((g.total[cur] || 0) + v) * 100) / 100; groups.set(key, g); };
    if (pr.by === 'group') for (const t of r.tasks) { const g = t.group ? t.group.handle : ''; const cur = t.payout ? t.payout.cur : (r.currency && r.currency.code); let v = t.payout ? t.payout.amount : 0;
      if (!t.payout) for (const s of r.sheet) for (const x of s.tasks) if (x.hashtag === t.hashtag && x.amount) v += x.amount;
      add(g, t.group ? t.group.name : Tx('SayInNoGroup', "In no group"), t, cur, v); }
    else for (const s of r.sheet) for (const x of s.tasks) { const t = r.tasks.find(y => y.hashtag === x.hashtag); if (t) add(s.handle, (people.get(s.handle) || { name: s.handle }).name, t, x.cur, x.amount || 0); }
    const list = [...groups.values()].sort((a, b) => b.tasks.length - a.tasks.length);
    const taskRow = t => '<tr><th scope="row"><a href="/' + esc(t.hashtag) + '">' + esc(t.title) + '</a></th><td>' + esc(t.payees.map(h => (people.get(h) || { name: h }).name).join(', ')) + '</td><td>' + (t.finished ? esc(new Date(t.finished).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })) : '<span class="dim">' + Hx('SayLogged5vzv', "logged") + '</span>') + '</td>'
      + '<td class="num">' + (t.payout ? esc(gbMoney(t.payout.amount, t.payout.cur)) : t.hours ? Hx('SayH37at', "{} h", t.hours) : '<span class="dim">–</span>') + '</td></tr>';
    return bar + list.map(g => '<section class="prgrp"><h3><span>' + esc(g.label) + ' <small class="dim">' + n(g.tasks.length) + '</small></span><b>' + prMoney(g.total) + '</b></h3><div class="pftable"><table><tbody>' + g.tasks.map(taskRow).join('') + '</tbody></table></div></section>').join('');
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest || !e.target.closest('.pr')) return;
    const tab = e.target.closest('[data-prtab]'), by = e.target.closest('[data-prby]'), who = e.target.closest('.prwho'), add = e.target.closest('[data-pradd]');
    if (tab) { e.preventDefault(); pr.tab = tab.dataset.prtab; const a = new URLSearchParams(location.search); if (pr.tab === 'mine') a.delete('tab'); else a.set('tab', pr.tab); a.delete('page'); a.delete('start'); a.delete('add'); history.replaceState(null, '', location.pathname + (a.toString() ? '?' + a : '')); return render(); }
    if (by) { e.preventDefault(); pr.by = by.dataset.prby; return render(); }
    if (who) { const row = who.closest('tr'), more = row.nextElementSibling, open = who.getAttribute('aria-expanded') !== 'true'; who.setAttribute('aria-expanded', open); if (more) more.hidden = !open; return; }
    const hrow = e.target.closest('.prhrow');
    if (hrow) { const more = hrow.nextElementSibling, open = hrow.getAttribute('aria-expanded') !== 'true'; hrow.setAttribute('aria-expanded', open); if (more) more.hidden = !open; return; }
    if (add) {
      e.preventDefault(); add.disabled = true;
      const r = await post('/api/payroll', { do: 'period', project: e.target.closest('.pr').dataset.prproject, start: add.dataset.pradd }).catch(() => null);
      if (!r || !r.ok) { add.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      toast(r.already ? Tx('SayThisPayrollWasAddedAlready', "This payroll was added already") : Tx('SayPayrollAdded', "Payroll added")); render();
    }
  });
  document.addEventListener('change', async e => {
    if (!e.target.closest) return;
    const box = e.target.closest('.pr'); if (!box) return;
    const freq = e.target.closest('[data-prsettings] select[name="freq"]');
    if (freq) { const f = freq.value, k = f === 'weekly' || f === 'biweekly' ? 'weeks' : f; for (const l of box.querySelectorAll('[data-prfor]')) l.hidden = l.dataset.prfor !== k; return; }
    const proj = e.target.closest('[data-prproj]');
    if (proj) { history.pushState(null, '', urlOf('payroll') + '?project=' + encodeURIComponent(proj.value) + (pr.tab && pr.tab !== 'mine' ? '&tab=' + pr.tab : '')); return render(); }
    const period = e.target.closest('[data-prperiod]');
    if (period) { const a = new URLSearchParams(location.search); a.set('start', period.value); a.set('tab', 'tasks'); history.replaceState(null, '', location.pathname + '?' + a); return render(); }
    const rate = e.target.closest('[data-prrate]'), rent = e.target.closest('[data-prrent]'), el = rate || rent; if (!el) return;
    el.disabled = true;
    const r = await post('/api/payroll', { do: 'person', project: box.dataset.prproject, person: rate ? rate.dataset.prrate : rent.dataset.prrent, [rate ? 'rate' : 'rent']: el.value }).catch(() => null);
    el.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    toast(Tx('SaySaved', "Saved"));
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-prsettings], [data-pritem]'); if (!f) return;
    e.preventDefault(); const box = f.closest('.pr'), b = f.querySelector('button'); b.disabled = true;
    const v = k => f.elements[k] ? f.elements[k].value : '';
    let body;
    if (f.matches('[data-prsettings]')) { const fr = v('freq'); body = { do: 'settings', project: box.dataset.prproject, freq: fr, pay: fr === 'semimonthly' ? v('pay0') + ',' + v('pay1') : fr === 'monthly' ? v('paym') : v('payw'), anchor: v('anchor'), notes: v('notes') }; }
    else body = { do: 'item', project: box.dataset.prproject, period: f.dataset.pritem, person: v('person'), kind: v('kind'), amount: v('amount'), note: v('note') };
    const r = await post('/api/payroll', body).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(body.do === 'settings' ? Tx('SaySaved', "Saved") : Tx('SayAdded', "Added")); render();
  });

