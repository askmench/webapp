  /* Multi Calendar (Shervin, 13 December 2026, 7:23 pm): "multiple calendars of all the properties that are Genie-activated
     on the calendar, so that we can see all their existing reservations: the ones that are currently staying, and the ones
     that would be future check-in ... highlighted in a different color ... per each reservation, start to end. When I click,
     it would open up a modal of the reservation data with quick link shortcuts": its guest's chat, its property, its guest.
     The calendar Reservations drew, moved here: a row for each property Genie is on for (a multi-unit at the head of its
     units), a column for each day, each confirmed reservation a bar from its check-in to its check-out. Green: staying now.
     Blue: still to come. Gray: checked out. It opens three days back, so a stay begun lately shows where it began. */
  const mc = { from: '', days: 30, shut: new Set(), last: null, seq: 0 };
  const mcFrom = () => mc.from || pfShift(pfToday(), -3), mcQuery = () => 'from=' + encodeURIComponent(mcFrom()) + '&days=' + mc.days;
  const mcKey = () => '<p class="mckey" aria-label="' + Hx('SayWhatTheColorsSay', "What the colors say") + '"><span class="pfbar2 now"><span>' + Hx('SayStayingNow', "Staying now") + '</span></span><span class="pfbar2 ahead"><span>' + Hx('SayStillToCome', "Still to come") + '</span></span><span class="pfbar2 past"><span>' + Hx('SayCheckedOut', "Checked out") + '</span></span></p>';
  views.multicalendar = async () => { document.title = W('MultiCalendar') + ' | ' + SITE.name; return mcView('MultiCalendar', 'multicalendar', ''); };
  // The same calendar wherever it is shown (Shervin, 18 December 2026, 5:55 am: "The same Multi Calendar app can load in the
  // Calendar app, also in the Reservations app"): under its own name, under Calendar's as a tab, and in Reservations as a view.
  // `handle` and `view` are the app it is shown in; `tabs` is what that app puts between its name and the calendar.
  const mcBox = inner => '<div class="pf mcal">' + mcKey() + '<div id="mcout">' + inner + '</div></div>';
  async function mcView(handle, view, tabs) {
    if (!ME) return signInFirst();
    const r = await get('/api/multicalendar?' + mcQuery());
    if (r && r.loading) return pfLoading(handle, view, r);
    if (!r || r.none) return pfNone(handle);
    if (!r.ok) return appHead(handle) + tabs + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), r.error || '');
    mc.last = r;
    return appHead(handle) + tabs + mcBox(pfCal(r, mc, 'mc'));
  }
  async function mcLoad() {
    const seq = ++mc.seq, r = await ask('/api/multicalendar?' + mcQuery());
    if (seq !== mc.seq || !r || !$('mcout')) return;
    if (r.loading) { setTimeout(() => { if (seq === mc.seq) mcLoad(); }, 1200); return; }
    if (!r.ok) return toast(r.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    mc.last = r; $('mcout').innerHTML = pfCal(r, mc, 'mc');
  }
  document.addEventListener('change', e => { if (e.target.matches('[data-mcdays]')) { mc.days = Number(e.target.value) || 30; mcLoad(); } });
  document.addEventListener('click', e => {
    const shift = e.target.closest('[data-mcshift]'), today = e.target.closest('[data-mctoday]'), fold = e.target.closest('[data-mcfold]'), foldAll = e.target.closest('[data-mcfoldall]'), out = $('mcout');
    if (shift) { mc.from = pfShift(mcFrom(), Number(shift.dataset.mcshift) * Math.max(7, Math.round(mc.days / 2))); return mcLoad(); }
    if (today) { mc.from = ''; return mcLoad(); }
    if ((fold || foldAll) && mc.last && out) {                  // a multi-unit's group opens and closes on the page, from what was last read
      const left = (out.querySelector('.pfcal') || {}).scrollLeft || 0;
      if (fold) mc.shut.has(fold.dataset.mcfold) ? mc.shut.delete(fold.dataset.mcfold) : mc.shut.add(fold.dataset.mcfold);
      else { mc.shut.clear(); if (foldAll.dataset.mcfoldall === '1') for (const l of mc.last.lanes || []) if (l.multi) mc.shut.add(l.h); }
      out.innerHTML = pfCal(mc.last, mc, 'mc'); const cal = out.querySelector('.pfcal'); if (cal) cal.scrollLeft = left;
    }
  });
