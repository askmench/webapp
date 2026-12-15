  /* Task Mapper (Shervin, 15 December 2026, 7:39 am; apps/7691979.js): "map all the tasks of the checkout cleaning jobs of all
     the reservations that have been imported by PMS connections that have Genie activated". At the top, every checkout of
     the listings Genie is on for, the soonest first, beside its cleaning task: the reservation opens in its window, and the
     task in the task's, each a press away, with when the task was made on Mench, its state and its people, and how the
     checkout stands. Below them, the cleaning tasks that were cancelled or moved, with what happened to their reservation.
     What needs a look is marked amber, and a chip shows it alone. It only reads: a task is changed in its own window. */
  const tm = { days: 0, show: '', q: '', data: null };
  const TM_OK = ['linked', 'byhand', 'done'], TM_LOOK = ['missing', 'twice', 'otherday', 'dropped', 'extendedopen'];
  const tmTone = s => TM_OK.includes(s) ? 'ok' : TM_LOOK.includes(s) ? 'warn' : 'info';
  // how a checkout stands: a few words, and the sentence behind them where the pointer rests
  const tmWord = (s, r) => ({ linked: Tx('SayLinked', "Linked"), byhand: Tx('SayMadeByHand', "Made by hand"), done: Tx('SayDone', "Done"), extended: Tx('SayExtended', "Extended"), extendedopen: Tx('SayExtendedTaskOpen71ao', "Extended, task open"), later: Tx('SayNotYet', "Not yet"),
    notemplate: Tx('SayNoTemplate', "No template"), past: Tx('SayAlreadyPast', "Already past"), hidden: Tx('SayPrivateTask', "Private task"), missing: Tx('SayMissing', "Missing"), twice: Tx('SayTwoTasks', "Two tasks"), otherday: Tx('SayAnotherDay', "Another day"), dropped: Tx('SayTaskCancelled', "Task cancelled") })[s] || s;
  const tmWhy = (s, r) => ({ linked: Tx('SayATaskReferencesThisReservationDueOnItsChecko6tym', "A task references this reservation, due on its checkout day"), byhand: Tx('SayNoTaskReferencesTheReservationButOneMadeByHa6ve8', "No task references the reservation, but one made by hand or imported is there for this room that day"),
    done: Tx('SayItsCleaningTaskIsFinished', "Its cleaning task is finished"), extended: Tx('SayTheSameGuestChecksInAgainHereThatDayThereIsN6728', "The same guest checks in again here that day: there is no checkout to clean"), extendedopen: Tx('SayTheGuestStaysOnButATaskForThisCheckoutIsStil8dqt', "The guest stays on, but a task for this checkout is still open: the next checkout sync cancels it"),
    later: Tx('SayNoTaskYetTheCheckoutSyncMakesThemDaysAhead0v1x', "No task yet: the checkout sync makes them {} days ahead", r.syncDays), notemplate: Tx('SayNoTaskThisListingHasNoCleaningTaskTemplateIn58rn', "No task: this listing has no Cleaning Task Template in its PMS"), past: Tx('SayNoTaskAndItsCleaningTimeIsAlreadyOver0twk', "No task, and its cleaning time is already over"),
    hidden: Tx('SayATaskIsThereThatYouMayNotOpen', "A task is there that you may not open"), missing: Tx('SayNoTaskThoughTheCheckoutSyncShouldHaveMadeOne38vs', "No task, though the checkout sync should have made one: run it, or check the listing's Cleaning Task Group"),
    twice: Tx('SayMoreThanOneOpenTaskForThisCheckout', "More than one open task for this checkout"), otherday: Tx('SayItsTaskIsDueOnAnotherDayThanTheCheckout', "Its task is due on another day than the checkout"), dropped: Tx('SayItsTaskWasCancelledThoughTheCheckoutStillNee7y7w', "Its task was cancelled, though the checkout still needs a cleaning") })[s] || '';
  const tmDay = d => d === pfToday() ? Tx('SayToday', "Today") : d === pfShift(pfToday(), 1) ? Tx('SayTomorrow', "Tomorrow") : pfDay(d);
  const tmStamp = iso => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
  const tmHm = v => String(v || '').slice(11, 16);
  const tmRes = b => '<button type="button" class="tmres" data-pfbook="' + esc(b.h) + '" title="' + esc(Tx('SayOpenTheReservation', "Open the reservation")) + '"><b>' + esc(b.guest || b.code || b.h) + '</b><small>' + esc([b.code, b.ch].filter(Boolean).join(' · ')) + '</small><small>' + esc(pfDay(b.in) + ' → ' + pfDay(b.out)) + '</small></button>';
  const tmPlace = l => esc(l.t) + (l.parent ? '<small>' + esc(l.parent) + '</small>' : '') + (l.group ? '<small class="dim">' + esc(l.group) + '</small>' : '');
  // when a task was made on Mench, and by whom
  const tmMade = t => '<small class="tmmade">' + esc(Tx('SayMadeOnMench2v0u', "Made on Mench {}", tmStamp(t.time))) + (t.author ? ' · ' + esc(t.author.name) : '') + '</small>';
  // a task: its title, a press away; its state; when it starts and is due; who it is given to; when it was made
  const tmTask = t => '<div class="tmtask"><a href="' + esc(taskHref(t.hashtag)) + '" data-tmtask="' + esc(t.hashtag) + '">' + icon('list-check') + '<span>' + esc(t.title || '#' + t.hashtag) + '</span></a>'
    + '<small><i class="tmts s-' + esc(low(t.state)) + '">' + esc(t.state) + '</i>' + (t.start || t.due ? ' ' + esc([tmHm(t.start), tmHm(t.due)].filter(Boolean).join('–')) : '') + '</small>'
    + (t.people && t.people.length ? '<small class="dim">' + esc(t.people.map(p => p.name).join(', ')) + '</small>' : '') + tmMade(t) + '</div>';
  // the chips narrow the checkouts; Needs a look and the search narrow the changed tasks below them too
  const tmFits = (x, below) => {
    if (tm.show === 'look' && !x.look) return false;
    if (!below && ((tm.show === 'task' && !x.tasks.length) || (tm.show === 'none' && (x.tasks.length || x.state === 'hidden')) || (tm.show === 'notemplate' && x.state !== 'notemplate'))) return false;
    if (!tm.q) return true;
    const hay = low([x.b.guest, x.b.code, x.b.ch, x.l.t, x.l.parent, x.l.group, ...(x.tasks || [x.task]).filter(Boolean).flatMap(t => [t.hashtag, t.title])].filter(Boolean).join(' '));
    return low(tm.q).split(/\s+/).filter(Boolean).every(w => hay.includes(w));
  };
  views.taskmapper = async () => {
    document.title = W('TaskMapper') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/taskmapper' + (tm.days ? '?days=' + tm.days : ''));
    if (r && r.loading) return pfLoading('TaskMapper', 'taskmapper', r);
    if (!r || r.none) return pfNone('TaskMapper');
    if (!r.ok) return appHead('TaskMapper') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || ''));
    tm.data = r; tm.days = r.days;
    return appHead('TaskMapper') + '<div class="pf tm">' + tmHead(r) + '<div id="tmout">' + tmBody(r) + '</div></div>';
  };
  function tmHead(r) {
    const s = r.sums;
    return '<div class="tmhead"><p>' + Hx('SayCheckoutsFromTodayToWithACleaningTask3t36', "{} checkouts from today to {}: {} with a cleaning task.", '<b>' + n(s.checkouts) + '</b>', esc(pfDay(r.to)), '<b>' + n(s.withTask) + '</b>')
      + ' ' + (s.look ? Hx('SayNeedALook3g8e', "{} need a look.", '<b class="tmlook">' + n(s.look) + '</b>') : Hx('SayNothingNeedsALook70wm', "Nothing needs a look."))
      + '<small class="dim">' + Hx('SayTasksAreMadeDaysAheadForTheOfTheListingsGeni1wtk', "Tasks are made {} days ahead, for the {} of the {} listings Genie is on for that have a Cleaning Task Template.", n(r.syncDays), n(r.templated), n(r.listings)) + '</small></p>'
      + '<label class="tmdays"><span>' + Hx('SayCheckoutsOfTheNext', "Checkouts of the next") + '</span><select class="field" data-tmdays>' + r.windows.map(d => '<option value="' + d + '"' + (d === r.days ? ' selected' : '') + '>' + esc(Tx('SayDays8xns', "{} days", d)) + '</option>').join('') + '</select></label></div>'
      + '<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input class="field" id="tmq" type="search" value="' + esc(tm.q) + '" placeholder="' + esc(Tx('SayGuestCodeListingOrTask20hr', "Guest, code, listing or task")) + '" aria-label="' + esc(Tx('SaySearchTheCheckoutsAndTasks', "Search the checkouts and tasks")) + '"></div>'
      + '<div class="pfrow tmchips">' + tmChip('', Tx('SayEveryCheckout', "Every checkout"), s.checkouts) + tmChip('look', Tx('SayNeedsALook', "Needs a look"), s.look) + tmChip('task', Tx('SayWithATask', "With a task"), s.withTask)
      + tmChip('none', Tx('SayNoTask', "No task"), s.checkouts - s.withTask - (s.hidden || 0)) + tmChip('notemplate', Tx('SayNoTemplate', "No template"), s.notemplate || 0) + '</div></div>';
  }
  const tmChip = (v, label, k) => '<button type="button" class="pfchip" data-tmshow="' + v + '" aria-pressed="' + (tm.show === v) + '">' + esc(label) + ' <small>' + n(k) + '</small></button>';
  function tmBody(r) {
    const rows = r.rows.filter(x => tmFits(x)), changed = r.changed.filter(x => tmFits(x, true));
    const head = '<thead><tr><th scope="col">' + Hx('SayCheckout', "Checkout") + '</th><th scope="col">' + esc(W('Listings')) + '</th><th scope="col">' + Hx('SayReservation', "Reservation") + '</th><th scope="col">' + Hx('SayCleaningTask', "Cleaning task") + '</th><th scope="col">' + Hx('SayHowItStands', "How it stands") + '</th></tr></thead>';
    const top = rows.length ? '<div class="pftable tmgrid"><table>' + head + '<tbody>' + rows.map(x => '<tr class="tm-' + tmTone(x.state) + '"><td class="tmday"><b>' + esc(tmDay(x.b.out)) + '</b></td><th scope="row">' + tmPlace(x.l) + '</th><td class="tmrc">' + tmRes(x.b) + '</td>'
      + '<td class="tmtc' + (x.tasks.length ? '' : ' none') + '">' + (x.tasks.length ? x.tasks.map(tmTask).join('') : '<span class="dim">–</span>') + '</td>'
      + '<td class="tmsc"><span class="tmst ' + tmTone(x.state) + '" title="' + esc(tmWhy(x.state, r)) + '">' + icon(tmTone(x.state) === 'ok' ? 'circle-check' : tmTone(x.state) === 'warn' ? 'circle-xmark' : 'circle-info') + esc(tmWord(x.state, r)) + '</span><small class="dim tmwhy">' + esc(tmWhy(x.state, r)) + '</small></td></tr>').join('') + '</tbody></table></div>'
      : empty(Tx('SayNothingHere', "Nothing here"), r.rows.length ? Tx('SayNoCheckoutFits68hb', "No checkout fits.") : Tx('SayNoCheckoutInTheseDaysAtTheListingsGenieIsOnF6gu4', "No checkout in these days at the listings Genie is on for."));
    // what happened to a changed task, in a line
    const what = x => { const t = x.task, by = t.stateBy ? t.stateBy.name : '', res = x.why === 'cancelled' ? Tx('SayTheReservationIs4sl1', "the reservation is {}", x.b.status || Tx('SayCancelled6u8f', "cancelled")) : x.why === 'extended' ? Tx('SayTheStayWasExtended93kk', "the stay was extended") : x.why === 'moved' ? Tx('SayTheCheckoutMoved5hqv', "the checkout moved") : '';
      if (x.kind === 'moved') return Tx('SayMovedFirstDueNow68yo', "Moved: first due {}, now {}", pfDay(t.firstDue.slice(0, 10)), pfDay(t.due.slice(0, 10)));
      if (x.kind === 'open') return Tx('SayStillOpenThough0r2i', "Still open, though {}", res);
      const when = t.stateAt ? Tx('SayCancelled0qe8', "Cancelled {}", tmStamp(t.stateAt)) + (by ? ' ' + Tx('SayBy0l3o', "by {}", by) : '') : Tx('SayCancelled', "Cancelled");
      return x.kind === 'dropped' ? when + ', ' + Tx('SayThoughTheCheckoutStillNeedsACleaning40ux', "though the checkout still needs a cleaning") : when + (res ? ': ' + res : ''); };
    const below = '<h3 class="tmh">' + Hx('SayCancelledAndMovedTasks', "Cancelled and moved tasks") + ' <small>' + n(changed.length) + '</small></h3>'
      + (changed.length ? '<div class="pftable tmgrid"><table><thead><tr><th scope="col">' + Hx('SayCheckout', "Checkout") + '</th><th scope="col">' + esc(W('Listings')) + '</th><th scope="col">' + Hx('SayReservation', "Reservation") + '</th><th scope="col">' + Hx('SayCleaningTask', "Cleaning task") + '</th><th scope="col">' + Hx('SayWhatHappened', "What happened") + '</th></tr></thead><tbody>'
        + changed.map(x => '<tr class="tm-' + (x.look ? 'warn' : 'info') + '"><td class="tmday"><b>' + esc(tmDay(x.b.out)) + '</b></td><th scope="row">' + tmPlace(x.l) + '</th><td class="tmrc">' + tmRes(x.b) + '<small class="tmrs">' + esc(x.b.status) + '</small></td><td class="tmtc">' + tmTask(x.task) + '</td>'
          + '<td class="tmsc"><span class="tmwhat ' + (x.look ? 'warn' : 'info') + '">' + icon(x.look ? 'circle-xmark' : x.kind === 'moved' ? 'calendar' : 'circle-info') + '<span>' + esc(what(x)) + '</span></span></td></tr>').join('') + '</tbody></table></div>'
        : '<p class="dim tmnone">' + (r.changed.length ? Hx('SayNoChangedTaskFits943u', "No changed task fits.") : Hx('SayNoCleaningTaskWasCancelledOrMoved0s9g', "No cleaning task was cancelled or moved.")) + '</p>');
    return '<h3 class="tmh">' + Hx('SayCheckouts', "Checkouts") + ' <small>' + (rows.length === r.rows.length ? n(rows.length) : Tx('SayOf0d97', "{} of {}", n(rows.length), n(r.rows.length))) + '</small></h3>' + top + below;
  }
  const tmRedraw = () => { const out = $('tmout'); if (out && tm.data) out.innerHTML = tmBody(tm.data); };
  document.addEventListener('click', e => {
    if (!e.target.closest || !document.querySelector('.pf.tm')) return;
    const show = e.target.closest('[data-tmshow]');
    if (show) { tm.show = show.dataset.tmshow; for (const b of document.querySelectorAll('[data-tmshow]')) b.setAttribute('aria-pressed', String(b.dataset.tmshow === tm.show)); return tmRedraw(); }
  });
  // a task opens in its window over the page, which stays where it is: caught before the page's own handling of links follows it
  document.addEventListener('click', e => {
    const task = e.target.closest && e.target.closest('[data-tmtask]');
    if (!task || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); e.stopPropagation(); taskOpen(task.dataset.tmtask);
  }, true);
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-tmdays]')) { tm.days = Number(e.target.value) || 0; render(); } });
  document.addEventListener('input', e => { if (e.target.id !== 'tmq') return; tm.q = e.target.value.trim(); tmRedraw(); });

