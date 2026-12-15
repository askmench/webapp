  /* Payroll (Shervin, 14 December 2026, 4:37 and 4:44 pm; apps/7687070.js): each project's payroll, period by period. It opens on the
     current period by the project's settings; each period is added by hand, or by a loop that references @PayrollNextPeriod.
     Three tabs: the payroll itself, its team members (their rate and rent), and the tasks it is made of, totalled by person
     or by task group. */
  const pr = { tab: 'payroll', by: 'person' };
  const prDay = d => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); };
  const prSpan = p => { const [a, b] = [prDay(p.start), prDay(p.end)]; return a.replace(/,? \d{4}$/, '') + ' – ' + b; };
  const prMoney = bag => { const e = Object.entries(bag || {}).filter(([, v]) => v); return e.length ? e.map(([c, v]) => esc(gbMoney(v, c))).join('<br>') : '<span class="dim">–</span>'; };
  const prUrl = (r, more = {}) => { const a = new URLSearchParams(); if (r.project) a.set('project', r.project.handle); for (const [k, v] of Object.entries(more)) if (v) a.set(k, v); const qs = a.toString(); return urlOf('payroll') + (qs ? '?' + qs : ''); };
  const PR_FREQ = () => ({ weekly: Tx('SayEveryWeek', "Every week"), biweekly: Tx('SayEveryTwoWeeks', "Every two weeks"), semimonthly: Tx('SayTwiceAMonth', "Twice a month"), monthly: Tx('SayOnceAMonth', "Once a month") });
  views.payroll = async () => {
    document.title = W('Payroll') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const at = new URLSearchParams(location.search);
    if (at.get('tab')) pr.tab = at.get('tab');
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
    const bar = '<div class="tabs rttabs" role="tablist">' + tab('payroll', W('Payroll')) + tab('team', Tx('SayTeamMembers', "Team members")) + tab('tasks', Tx('SayTasks', "Tasks")) + '</div>';
    const body = pr.tab === 'team' ? prTeam(r) : pr.tab === 'tasks' ? prTasks(r) : prPayroll(r);
    return appHead('Payroll') + '<div class="pf pr" data-prproject="' + esc(r.project.handle) + '">' + head + bar + (r.reading ? '<p class="pad dim">' + Hx('SayReadingYourTeamFromYourConnections37aq', "Reading your team from your connections…") + '</p>' : '') + body + '</div>';
  };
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
      : set.saved ? '<p class="prstate">' + icon('circle-info') + '<span>' + Hx('SayThisIsAPreviewAddThisPayrollToAddExpensesAnd0duw', "This is a preview. Add this payroll to add expenses and adjustments to it.") + '</span><button type="button" class="btn small" data-pradd="' + esc(p.start) + '">' + Hx('SayAddThisPayroll', "Add this payroll") + '</button></p>'
      : '<p class="prstate">' + icon('circle-info') + '<span>' + Hx('SayShownTwiceAMonthPaidOnThe22ndAndThe7thSaveTh6xjg', "Shown twice a month, paid on the 22nd and the 7th. Save the settings below to keep them and add each payroll.") + '</span></p>';
    const totals = '<div class="prtot">' + (Object.keys(r.totals).length ? Object.entries(r.totals).map(([c, v]) => '<div><b>' + esc(gbMoney(v, c)) + '</b><small>' + Hx('SayToPayIn33te', "to pay in {}", esc(c)) + '</small></div>').join('') : '<div><b>' + esc(gbMoney(0, (r.currency && r.currency.code) || 'CAD')) + '</b><small>' + Hx('SayNothingToPayYet1ff9', "nothing to pay yet") + '</small></div>')
      + '<div><b>' + n(r.sheet.filter(s => Object.values(s.net).some(v => v)).length) + '</b><small>' + Hx('SayOfPeoplePaid16av', "of {} people paid", n(r.people.length)) + '</small></div><div><b>' + n(r.tasks.length) + '</b><small>' + Hx('SayTasks1h66', "tasks") + '</small></div></div>';
    const lines = s => {
      const out = s.tasks.map(t => '<li><a href="/' + esc(t.hashtag) + '">' + esc(t.title) + '</a><span class="dim">' + (t.custom ? Hx('SayH37at', "{} h", t.hours) + (t.amount === null ? ' · ' + Hx('SayNoRate0i0u', "no rate") : '') : t.split > 1 ? Hx('SaySharedBy7qrk', "shared by {}", n(t.split)) : '') + '</span><b>' + (t.amount === null ? '–' : esc(gbMoney(t.amount, t.cur))) + '</b></li>');
      for (const x of s.expenses) out.push('<li><a href="/' + esc(x.hashtag) + '">' + esc(x.note) + '</a><span></span><b>' + esc(gbMoney(x.amount, x.cur)) + '</b></li>');
      for (const x of s.adjustments) out.push('<li><a href="/' + esc(x.hashtag) + '">' + esc(x.note) + '</a><span></span><b>' + esc(gbMoney(x.amount, x.cur)) + '</b></li>');
      if (s.rent) out.push('<li><span>' + Hx('SayRent', "Rent") + '</span><span></span><b>−' + esc(gbMoney(s.rent, r.currency && r.currency.code)) + '</b></li>');
      return out.length ? '<ul class="prlines">' + out.join('') + '</ul>' : '<p class="dim">' + Hx('SayNothingInThisPeriod8iox', "Nothing in this period.") + '</p>';
    };
    const extra = s => { const t = {}; for (const x of [...s.expenses, ...s.adjustments]) t[x.cur] = (t[x.cur] || 0) + x.amount; return t; };
    const rows = r.sheet.length ? '<div class="pftable prsheet"><table><thead><tr><th scope="col">' + Hx('SayPerson', "Person") + '</th><th scope="col" class="num">' + Hx('SayTasks', "Tasks") + '</th><th scope="col" class="num">' + Hx('SayHours', "Hours") + '</th><th scope="col" class="num">' + Hx('SayExpensesAndAdjustments', "Expenses and adjustments") + '</th><th scope="col" class="num">' + Hx('SayRent', "Rent") + '</th><th scope="col" class="num">' + Hx('SayToPay', "To pay") + '</th></tr></thead><tbody>'
      + r.sheet.map(s => { const who = people.get(s.handle) || { name: s.handle };
        return '<tr class="prrow" data-prperson="' + esc(s.handle) + '"><th scope="row"><button type="button" class="prwho" aria-expanded="false">' + icon('chevron-right') + '<span>' + esc(who.name) + '</span></button><small class="dim">' + (who.kind === 'team' ? Hx('SayTeamUser', "Team user") : who.role === 'admin' || who.role === 'maker' ? Hx('SayAdministrator', "Administrator") : Hx('SayMember', "Member")) + '</small></th>'
          + '<td class="num">' + n(s.tasks.filter(t => !t.custom).length) + '</td><td class="num">' + (s.hours ? s.hours : '<span class="dim">–</span>') + (s.unpriced ? ' <small class="bad" title="' + Hx('SayHoursWithNoHourlyRateSetOneInTeamMembers3zxq', "Hours with no hourly rate: set one in Team members") + '">' + icon('circle-info') + '</small>' : '') + '</td>'
          + '<td class="num">' + prMoney(extra(s)) + '</td><td class="num">' + (s.rent ? '−' + esc(gbMoney(s.rent, r.currency && r.currency.code)) : '<span class="dim">–</span>') + '</td><td class="num"><b>' + prMoney(s.net) + '</b></td></tr>'
          + '<tr class="prmore" hidden><td colspan="6">' + lines(s) + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<p class="pad dim">' + Hx('SayNoOneIsInThisProjectYetAddItsPeopleIn3ep4', "No one is in this project yet. Add its people in {}.", '<a class="at" href="' + urlOf('workspaces') + '">' + esc(W('Workspaces')) + '</a>') + '</p>';
    const item = p.added && r.people.length ? '<form class="pradd" data-pritem="' + esc(p.hashtag) + '" autocomplete="off"><h3>' + Hx('SayAddAnExpenseOrAnAdjustment', "Add an expense or an adjustment") + '</h3>'
      + '<select name="person" required aria-label="' + Hx('SayPerson', "Person") + '"><option value="">' + Hx('SayWho1hsk', "Who…") + '</option>' + r.people.map(x => '<option value="' + esc(x.handle) + '">' + esc(x.name) + '</option>').join('') + '</select>'
      + '<select name="kind" aria-label="' + Hx('SayKind', "Kind") + '"><option value="expense">' + Hx('SayExpensePaidBack', "Expense paid back") + '</option><option value="adjustment">' + Hx('SayAdjustment', "Adjustment") + '</option></select>'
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
    if (tab) { e.preventDefault(); pr.tab = tab.dataset.prtab; const a = new URLSearchParams(location.search); a.set('tab', pr.tab); history.replaceState(null, '', location.pathname + '?' + a); return render(); }
    if (by) { e.preventDefault(); pr.by = by.dataset.prby; return render(); }
    if (who) { const row = who.closest('tr'), more = row.nextElementSibling, open = who.getAttribute('aria-expanded') !== 'true'; who.setAttribute('aria-expanded', open); if (more) more.hidden = !open; return; }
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
    if (proj) { history.pushState(null, '', urlOf('payroll') + '?project=' + encodeURIComponent(proj.value) + '&tab=' + pr.tab); return render(); }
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

