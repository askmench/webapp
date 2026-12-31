  /* Payroll (apps/7687070.js): what one person is paid, in their window in People (apps/5699101.page.js), which leaves room for it. For each payroll that whoever looks runs: their hourly rate, what is still to be paid to them, and their latest
     payrolls, each opening to what made it up (GET /api/payroll?view=person). Whoever runs none that pays them sees no such part */
  async function prBox(h) {
    const r = await ask('/api/payroll?view=person&person=' + encodeURIComponent(h)).catch(() => null), box = $('prbox'); if (!box || box.dataset.prbox !== h || !r || !r.ok || r.none) return;
    const some = bag => Object.values(bag || {}).some(v => v), at = (x, more) => esc(prUrl({ space: x.space }, { tab: 'payroll', ...more }));
    box.innerHTML = '<h3>' + esc(menuSay('PersonSections', 'pay')) + '</h3><div class="pr prone">' + r.pays.map(x => '<p class="prat"><b>' + esc(x.space.name) + '</b><span>' + (x.rate === null ? Hx('SayNoHourlyRate', "No hourly rate") : Hx('SayAnHour0d5t', "{} an hour", esc(gbMoney(x.rate, x.space.code)))) + (some(x.due) ? ' · <b>' + Hx('SayToBePaid9jm9', "{} to be paid", prMoney(x.due)) + '</b>' : '') + '</span></p>'
      + (x.history.length ? '<ul class="prhl">' + x.history.map(p => prHistRow(r, p)).join('') + '</ul>' : '<p class="dim">' + Hx('SayNoPayrollPaysThemAnythingYet6p4w', "No {payroll} pays them anything yet.") + '</p>') + '<p class="hint"><a class="u" href="' + at(x) + '">' + (x.more ? Hx('SayAllTheirPayrollsAreIn9pdc', "All their {payrolls} are in {}", esc(W('Payroll'))) : Hx('SayOpen3uj6', "Open {}", esc(W('Payroll')))) + '</a></p>').join('') + '</div>';
    box.hidden = false;
  }
