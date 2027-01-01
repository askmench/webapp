  /* Task Mapper (apps/7691979.js): the cleaning tasks of the days ahead on one calendar. A tight line for each home Genie is on for:
     the intents and the entities its custom fields name, then a column for each day, and where a guest leaves, the task made for
     it: a link that says the day it was made. One that was cancelled stays in its day, struck
     through; one that moved leaves an arrow with the day it is due now; a checkout with no task is a dash. At the end of a line
     stands how many tasks the home has, at the foot how many each day has, and in the corner all of them. Resting on one says the
     rest: how it stands, whose it is, when, and the reservation it is for. What needs a look has an amber edge. All of it is in
     sight at once, on a phone too (tmFit). It only reads: a task is changed in its own window. */
  const tm = { days: 0, show: '', pms: 'active', q: '', data: null };
  const tmDay = d => (d.length > 10 ? new Date(d) : new Date(d + 'T12:00:00')).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });      // a day, or the moment something was made, without its year
  const tmCells = l => Object.values(l.days).flat(), tmOwn = (cells, cancelled) => cells.filter(c => c.task && !c.to && !c.kind && (c.is === 'cancelled') === cancelled).length;      // the tasks that stand there, and those that were cancelled: a mark of one that is due elsewhere is none, nor is what follows a stay besides its cleaning
  const tmWork = c => (c.kind && (tm.data.kinds || []).find(k => k.h === c.kind)) || null;      // the kind of work it is, where it is no cleaning
  // how it stands, in a sentence: the first line of its state on Mench (@CheckoutStates, apps/7748583.js), or what happened to it and to its reservation
  function tmSaid(c, day) {
    if (tmWork(c)) return tmWork(c).name;
    const t = c.task, by = t && t.stateBy ? t.stateBy.name : '', what = c.why === 'cancelled' ? Tx('SayTheReservationIs4sl1', "the {reservation} is {}", c.b.status || Tx('SayCancelled6u8f', "cancelled")) : c.why === 'extended' ? Tx('SayTheStayWasExtended93kk', "the stay was extended") : c.why === 'elsewhere' ? Tx('SayTheGuestMovedToAnotherListing5t1h', "the {guest} moved to another {listing}") : c.why === 'moved' ? Tx('SayTheCheckoutMoved5hqv', "the checkout moved") : c.look ? Tx('SayThoughTheCheckoutStillNeedsACleaning40ux', "though the checkout still needs a cleaning") : '';
    if (c.is === 'moved') return Tx('SayMovedItWasDueAndIsDueNow5cbh', "Moved: it was due {}, and is due {} now", tmDay(day), tmDay(c.to));
    if (c.is === 'open') return Tx('SayStillOpenThough0r2i', "Still open, though {}", what);
    if (c.is === 'cancelled') return (t.stateAt ? Tx('SayCancelled0qe8', "Cancelled {}", tmStamp(t.stateAt)) + (by ? ' ' + Tx('SayBy0l3o', "by {}", by) : '') : Tx('SayCancelled', "Cancelled")) + (what ? (c.why ? ': ' : ', ') + what : '');
    const e = menuEntry('CheckoutStates', c.is); return e ? menuFill(e.about || '', [tm.data.syncDays]) : c.is;
  }
  const tmKind = c => c.to && c.is !== 'elsewhere' ? 'moved' : !c.task && c.is === 'hidden' ? 'shut' : !c.task || c.to ? 'none' : c.is === 'cancelled' ? 'cancelled' : low(c.task.state);
  const tmSign = { cancelled: 'times', finished: 'check', moved: 'arrow-right', shut: 'lock' };
  // what is said in full, and in short where there is little room: tmFit chooses
  const tmTwo = (full, short) => '<span>' + full + '</span><b>' + short + '</b>', tmOf = d => (d.length > 10 ? new Date(d) : new Date(d + 'T12:00:00')).getDate();
  const tmMark = (kind, d) => (tmSign[kind] ? icon(tmSign[kind]) : '') + (kind === 'none' ? '–' : kind === 'shut' ? '' : tmTwo(esc(tmDay(d)), tmOf(d)));
  // one of them in its day: a press opens the task, or the reservation where there is no task
  function tmCell(c, day, at) {
    const kind = tmKind(c), t = c.task, work = tmWork(c), says = work ? coverIcon(work.cover, 'clipboard-check') : tmMark(kind, kind === 'moved' ? c.to : t && t.time), its = ' class="tmk ' + kind + (work ? ' tmw' : '') + (c.look ? ' look' : '') + '" data-tmat="' + at + '" aria-label="' + esc([pfDay(day), t && t.title, tmSaid(c, day), t && Tx('SayMadeOnMench2v0u', "Made on {Mench} {}", tmStamp(t.time))].filter(Boolean).join('. ')) + '"';
    return t ? '<a href="' + esc(appOn('tasks', t.hashtag)) + '" data-tmtask="' + esc(t.hashtag) + '"' + its + '>' + says + '</a>' : '<button type="button" data-pfbook="' + esc(c.b.h) + '"' + its + '>' + says + '</button>';
  }
  // which lines are shown; `but`: whatever that one choice says, to count what each of its choices leaves
  const TM_SHOWS = { look: l => tmCells(l).some(c => c.look), task: l => tmOwn(tmCells(l), false) > 0, none: l => tmCells(l).some(c => tmKind(c) === 'none'), notemplate: l => !!l.bare, cancelled: l => tmOwn(tmCells(l), true) > 0 };
  const tmOn = l => !l.off || tmCells(l).length > 0;      // among the active ones stands one its PMS has turned off since, as long as something stands on its line
  const tmFits = (l, but = '') => (but === 'pms' || !tm.pms || (tm.pms === 'active' ? tmOn(l) : !!l.off)) && (but === 'show' || !tm.show || TM_SHOWS[tm.show](l))
    && low(tm.q).split(/\s+/).filter(Boolean).every(w => low([l.t, ...l.also, l.parent, ...l.names.map(x => x.name), ...tmCells(l).flatMap(c => [c.b.guest, c.b.code, c.b.ch, c.task && c.task.title, c.task && c.task.hashtag])].filter(Boolean).join(' ')).includes(w));
  const tmSums = ({ sums: s, to }) => Hx('SayCleaningTasksForTheCheckoutsFromTodayTo78k4', "{} cleaning {tasks} for the {} checkouts from today to {}.", '<b>' + n(s.tasks) + '</b>', '<b>' + n(s.checkouts) + '</b>', esc(tmDay(to))) + ' '
    + (s.cancelled ? Hx('SayWereCancelled1gus', "{} were cancelled.", '<b>' + n(s.cancelled) + '</b>') + ' ' : '')
    + (s.look ? Hx('SayNeedALook3g8e', "{} need a look.", '<b class="tmlook">' + n(s.look) + '</b>') : Hx('SayNothingNeedsALook70wm', "Nothing needs a look."));
  const tmAsk = () => '/api/taskmapper' + (tm.days ? '?days=' + tm.days : '');
  views.taskmapper = async () => {
    document.title = W('TaskMapper') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get(tmAsk());
    if (r && r.loading) return pfLoading('TaskMapper', 'taskmapper', r);
    if (!r || r.none) return pfNone('TaskMapper');
    if (!r.ok) return appHead('TaskMapper') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || ''));
    tm.data = r; tm.days = r.days; ready = () => { tmFit(); tmWorks(); };
    const key = (kind, says) => '<span><span class="tmk ' + kind + '">' + tmMark(kind.split(' ')[0], r.today) + '</span> ' + says + '</span>';
    return appHead('TaskMapper') + '<div class="pf tm"><p class="tmhead" id="tmhead">' + tmSums(r) + '</p>'
      + '<div class="tmfind"><div class="tfind pffind">' + icon('search') + '<input class="field" id="tmq" type="search" value="' + esc(tm.q) + '" placeholder="' + esc(Tx('SayGuestCodeListingOrTask20hr', "{Guest}, code, {listing} or {task}")) + '" aria-label="' + esc(Tx('SaySearchTheCheckoutsAndTasks', "Search the checkouts and {tasks}")) + '"></div><div class="fline" id="tmf">' + tmPills(r) + '</div></div>'
      + '<p class="tmkey">' + key('pending', Hx('SayTheDayItsTaskWasMade', "The day its {task} was made")) + key('working', esc(W('Working'))) + key('finished', esc(W('Finished'))) + key('cancelled', esc(W('Cancelled'))) + key('moved', Hx('SayMovedToThatDay', "Moved to that day")) + key('none', esc(menuSay('CheckoutsShow', 'none'))) + key('pending look', esc(menuSay('CheckoutsShow', 'look')))
      + (r.kinds || []).filter(k => r.lines.some(l => tmCells(l).some(c => c.kind === k.h))).map(k => '<span><span class="tmk pending tmw">' + coverIcon(k.cover, 'clipboard-check') + '</span> ' + esc(k.name) + '</span>').join('') + '</p>'
      + '<div id="tmworks">' + (tm.works || '') + '</div><div id="tmout">' + tmGrid(r) + '</div></div>';
  };
  /* What else follows a stay (apps/7691979.follows.js): each kind with what it comes to in the days ahead, and the loop that does it, which can be run at once where it has some to make, or the press that begins one. Read once the calendar stands, since it is
     worked out from every reservation. What it is for is said until it is begun */
  async function tmWorks() {
    const box = $('tmworks'), r = box && await ask('/api/taskmapper?more=1'); if (!box || !box.isConnected || !r || !r.works) return;
    tm.more = r.works; box.innerHTML = tm.works = r.works.map(w => '<section class="tmwork">' + coverIcon(w.cover, 'clipboard-check') + '<div><b>' + esc(w.name) + '</b> <span class="dim">' + tmWorkSays(w) + '</span>' + (w.loop ? '' : '<p>' + esc(w.about) + '</p>') + '</div>'
      + (!w.loop ? '<button type="button" class="btn small line" data-tmbegin="' + esc(w.key) + '">' + Hx('SayBegin', "Begin") + '</button>' : (w.yours && w.makes && !w.why ? '<button type="button" class="btn small" data-looprun="' + esc(w.loop) + '">' + esc(W('RunLoopNow')) + '</button>' : '') + '<a class="btn small line" href="/' + esc(w.loop) + '">' + Hx('SayOpenItsLoop', "Open its {loop}") + '</a>') + '</section>').join('');
  }
  function tmWorkSays(w) {
    const days = tm.data.syncDays, at = w.homes === 1 ? Hx('SayAt1Home6l66', "at 1 home") : Hx('SayAtHomes4i66', "at {} homes", n(w.homes || 0)), there = w.stands || 0, more = w.makes || 0;
    if (w.why) return esc(w.why); if (w.loop && w.yours === undefined) return Hx('SayOn', "On"); if (w.makes === undefined) return ''; if (!there && !more) return w.key === 'damageclaims' ? Hx('SayNothingToClaimNow', "Nothing to claim now") : Hx('SayNoneIsNeededInTheNextDays609f', "None is needed in the next {} days, {}", days, at);
    if (w.key === 'damageclaims') return there + more === 1 ? Hx('Say1ToClaimNow3dad', "1 to claim now") : Hx('SayToClaimNow2s9e', "{} to claim now", n(there + more));
    if (!w.loop) return more === 1 ? Hx('SayItWouldMake1TaskInTheNextDays1mhe', "It would make 1 {task} in the next {} days, {}", days, at) : Hx('SayItWouldMakeTasksInTheNextDays76j8', "It would make {} {tasks} in the next {} days, {}", n(more), days, at);
    return [there === 1 ? Hx('Say1TaskInTheNextDays765u', "1 {task} in the next {} days", days) : there ? Hx('SayTasksInTheNextDays56cy', "{} {tasks} in the next {} days", n(there), days) : '', more ? Hx('SayToMakeAtItsNextRun99fq', "{} to make at its next run", n(more)) : '', at].filter(Boolean).join(', ');
  }
  // the calendar read again in its place: when its page is looked at again, and as soon as one of these loops was run
  beats.set('taskmapper', async () => { const r = $('tmout') && await ask(tmAsk()); if (!r || !r.ok || !$('tmout')) return; tm.data = r; $('tmhead').innerHTML = tmSums(r); tmDraw(); tmWorks(); });
  const TM_BEGINS = { inspectiontasks: w => [Tx('SayInspectEachHomeOnceItIsCleanBeforeTheNextGue0rcu', "Inspect each home once it is clean, before the next {guest} is in"), '@' + w.h + ' #' + w.template], damageclaims: w => [Tx('SayClaimWhatAGuestBrokeWhileTheSiteTheyBookedOn6hns', "Claim what {a guest} broke, while the site they booked on still takes it"), '@' + w.h + ' #' + w.template],
    longstaycleanings: w => [Tx('SayCleanAHomeEveryDaysWhileItsGuestStaysOn8j7l', "Clean a home every {} days while its {guest} stays on", w.every), '@' + w.h + ' ' + w.every] };
  document.addEventListener('click', e => { const on = e.target.closest && e.target.closest('[data-tmbegin]'), w = on && (tm.more || []).find(x => x.key === on.dataset.tmbegin); if (!w || !TM_BEGINS[w.key]) return; const [says, line] = TM_BEGINS[w.key](w);
    late('loopAdd', { says, lines: [line, '@' + H('TaskMapper'), ...(w.template ? ['+@' + ME.handle] : []), ...(w.space ? [';@' + w.space] : [])] }); });
  narrows('taskmapper', { in: tm, redraw: tmDraw, keys: { q: {}, show: { is: v => !!TM_SHOWS[v], says: v => menuSay('ChannelsFilters', 'state') + ': ' + menuSay('CheckoutsShow', v) }, pms: { base: 'active', says: v => menuSay('ListingsFilters', 'pms') + ': ' + menuSay('ListingsPMSStatus', v) },
    days: { is: v => /^\d{1,3}$/.test(v), base: () => (tm.data ? tm.data.syncDays : undefined), wide: null } } });
  const tmPills = r => { const of = (but, fit) => r.lines.filter(l => tmFits(l, but) && fit(l)).length, any = () => true;
    return pfPill('data-tmset="show"', esc(menuSay('ChannelsFilters', 'state')), menuPairs('CheckoutsShow', { '': of('show', any), ...Object.fromEntries(Object.entries(TM_SHOWS).map(([k, fit]) => [k, of('show', fit)])) }), tm.show)
      + pfPill('data-tmset="pms"', esc(menuSay('ListingsFilters', 'pms')), menuPairs('ListingsPMSStatus', { '': of('pms', any), active: of('pms', tmOn), inactive: of('pms', l => !!l.off) }).filter(x => x[0] !== 'deleted'), tm.pms, 'active')
      + pfPill('data-tmset="days"', Hx('SayDaysShown', "Days shown"), r.windows.map(d => [String(d), Hx('SayDays8xns', "{} days", d)]), String(r.days), String(r.syncDays)); };
  // the name of a home or an intent that is too long for its place is cut in its middle: its end says which it is
  const tmCut = t => { const at = t.length < 13 || /[^\x20-\u024f]/.test(t) ? 0 : Math.max(t.lastIndexOf(' ') + 1, t.length - 12); return at ? '<span>' + esc(t.slice(0, at)) + '</span><b><bdi>' + esc(t.slice(at)) + '</bdi></b>' : '<span>' + esc(t) + '</span>'; };
  // what the custom fields of a home name, each a link; a name nothing has on Mench is none, and stands out
  const tmNamed = x => { const at = x.name[0] === '@'; return x.lost ? '<em class="tmlook" title="' + esc(Tx('SayNothingOnMenchHasThisName7vvo', "Nothing on {Mench} has this name")) + '">' + esc(x.name) + '</em>' : '<a href="/' + esc(at ? x.name : x.name.slice(1)) + '" data-glance="' + esc(x.name) + '">' + (at ? '<span>' + esc(x.name) + '</span>' : tmCut(x.name)) + '</a>'; };
  const TM_SAYS = { intents: '#', entities: '@' };      // the columns before the days, and what the names in each begin with: which of them stand there, and in which order, is Mench's (@CheckoutColumns)
  function tmGrid(r) {
    const lines = r.lines.map((l, i) => ({ l, i })).filter(x => tmFits(x.l)); if (!lines.length) return nothingFits() || empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoListingFits6r0d', "No {listing} fits."));
    const days = [], says = menuPairs('CheckoutColumns').filter(([k]) => TM_SAYS[k]); for (let d = r.today; d <= r.to; d = pfShift(d, 1)) days.push(d);
    const said = (d, how) => new Date(d + 'T12:00:00').toLocaleDateString(undefined, how), week = d => new Date(d + 'T12:00:00').getDay() % 6 ? '' : ' we', sum = (cells, cls = '') => { const k = tmOwn(cells, false); return '<td class="tmt' + cls + (k ? '' : ' tmz') + '">' + n(k) + '</td>'; };
    const rank = c => c.kind ? 4 : c.to ? 2 : !c.task ? 3 : c.is === 'cancelled' ? 1 : 0;      // the task that stands comes before one that was cancelled
    return '<div class="tmcal" style="--tmdays:' + days.length + ';--tmsays:' + says.length + '"><table><colgroup><col class="tmcn">' + says.map(([k]) => '<col style="width:var(--tm-' + k + ')">').join('') + '<col class="tmcd" span="' + days.length + '"><col class="tmct"></colgroup><thead><tr><th scope="col" class="tmn">' + esc(menuSay('CheckoutColumns', 'listing')) + ' <small>' + n(lines.length) + '</small></th>'
      + says.map(([, name]) => '<th scope="col" class="tmf">' + name + '</th>').join('')
      + days.map((d, i) => '<th scope="col" class="' + (i ? '' : 'today') + week(d) + '"><small>' + tmTwo(esc(said(d, { weekday: 'short' })), esc(said(d, !i || tmOf(d) === 1 ? { month: 'short' } : { weekday: 'narrow' }))) + '</small>' + tmTwo(esc(tmDay(d)), tmOf(d)) + '</th>').join('') + '<th scope="col" class="tmt">' + esc(menuSay('CheckoutColumns', 'task')) + '</th></tr></thead><tbody>'
      + lines.map(({ l, i }) => '<tr' + (l.bare ? ' class="tmoff"' : '') + '><th scope="row" class="tmn"><div><button type="button" data-pfone="' + esc(l.h) + '" title="' + esc([l.t, ...l.also, l.bare ? tmSaid({ is: 'notemplate' }) : ''].filter(Boolean).join('\n')) + '">' + tmCut(l.t) + '</button>' + (l.also.length ? '<small>+' + l.also.length + '</small>' : '') + '</div></th>'
        + says.map(([k]) => '<td class="tmf"><div>' + l.names.filter(x => x.name[0] === TM_SAYS[k]).map(tmNamed).join('') + '</div></td>').join('')
        + days.map(d => '<td class="' + week(d).trim() + '">' + (l.days[d] || []).map((c, j) => [c, j]).sort((a, b) => rank(a[0]) - rank(b[0])).map(([c, j]) => tmCell(c, d, i + ' ' + d + ' ' + j)).join('') + '</td>').join('') + sum(tmCells(l)) + '</tr>').join('')
      + '</tbody><tbody class="tmend"><tr><th scope="row" class="tmn">' + Hx('SayAllTasks', "All {tasks}") + '</th>' + says.map(() => '<td class="tmf"></td>').join('') + days.map(d => '<td class="' + week(d).trim() + '">' + (tmOwn(lines.flatMap(x => x.l.days[d] || []), false) || '') + '</td>').join('') + sum(lines.flatMap(x => tmCells(x.l))) + '</tr></tbody></table></div>';
  }
  /* All of its days in sight: each day has as much of a date as there is room for (.tmtight has no signs beside it, .tmshort the day of the month alone). Where the days have no room beside what is said of a home, on a phone
     or with 60 of them, they stand on a line under it (.tmtwo); and only where that is not enough either does the calendar scroll sideways, beside the names (.tmside). Up and down the page alone scrolls: the days stay
     under its title, and the totals at its foot */
  function tmFit() {
    const box = document.querySelector('.tmcal'), head = document.querySelector('#main .head'); if (!box) return;
    const page = box.closest('.tm'), table = box.firstElementChild;
    for (const how of [[], ['tmtight'], ['tmshort'], ['tmtwo', 'tmtight'], ['tmtwo', 'tmshort'], ['tmshort', 'tmside']]) { for (const k of ['tmtight', 'tmshort', 'tmtwo', 'tmside']) page.classList.toggle(k, how.includes(k)); if (table.offsetWidth <= box.clientWidth + 1) break; }
    box.style.setProperty('--tmtop', (head ? (parseFloat(getComputedStyle(head).top) || 0) + head.offsetHeight : 0) + 'px'); box.style.setProperty('--tmend', ['tabbar', 'tabpull'].reduce((h, id) => h + ($(id) ? $(id).offsetHeight : 0), 0) + 'px');
  }
  window.addEventListener('resize', () => { if (document.querySelector('.tmcal')) tmFit(); });
  function tmDraw() {
    const out = $('tmout'), held = (document.activeElement || {}).dataset || {}; if (!out || !tm.data) return;
    const left = (out.firstElementChild || {}).scrollLeft || 0; tmShut(); $('tmf').innerHTML = tmPills(tm.data); out.innerHTML = tmGrid(tm.data); tmFit(); out.firstElementChild.scrollLeft = left;
    const again = held.tmset && document.querySelector('[data-tmset="' + held.tmset + '"]'); if (again) again.focus({ preventScroll: true });
  }
  // when a task is: its day with the hours, or both days where it begins on one and is due on another
  const tmWhen = ({ start, due }) => { const day = v => pfDay(v.slice(0, 10)), hour = v => v.slice(11, 16), whole = v => [day(v), hour(v)].filter(Boolean).join(', '); return start && due && start.slice(0, 10) !== due.slice(0, 10) ? whole(start) + ' – ' + whole(due) : due ? [day(due), [hour(start), hour(due)].filter(Boolean).join('–')].filter(Boolean).join(', ') : start ? whole(start) : ''; };
  // What a cell holds, whole, where the pointer rests or the keyboard is: how it stands; the task, its state, when it is and whose; when it was made; and the reservation, a press away
  const tmCard = { box: null, on: null, wait: 0, gone: 0 };
  function tmShut() { clearTimeout(tmCard.wait); clearTimeout(tmCard.gone); if (tmCard.box) tmCard.box.remove(); tmCard.box = tmCard.on = null; }
  function tmOpen(el) {
    const [i, day, j] = el.dataset.tmat.split(' '), l = tm.data && tm.data.lines[i], c = l && l.days[day] && l.days[day][j]; if (!c) return;
    tmShut(); const box = document.createElement('div'), t = c.task, b = c.b; box.className = 'glance tmcard'; box.setAttribute('role', 'tooltip');
    box.innerHTML = '<p><b>' + esc([l.t, ...l.also].join(', ')) + '</b> · ' + esc(pfDay(day)) + '</p><p class="' + (c.look ? 'tmlook' : 'dim') + '">' + esc(tmSaid(c, day)) + '</p>'
      + (t ? '<p><a href="' + esc(appOn('tasks', t.hashtag)) + '" data-tmtask="' + esc(t.hashtag) + '">' + icon('list-check') + ' ' + esc(t.title || '#' + t.hashtag) + '</a><small><i class="s-' + esc(low(t.state)) + '">' + esc(W(t.state)) + '</i> ' + esc(tmWhen(t)) + '</small>'
        + (t.people.length ? '<small>' + esc(t.people.map(p => p.name).join(', ')) + '</small>' : '') + '<small>' + esc(Tx('SayMadeOnMench2v0u', "Made on {Mench} {}", tmStamp(t.time))) + (t.author ? ' · ' + esc(t.author.name) : '') + '</small></p>' : '')
      + '<p><button type="button" data-pfbook="' + esc(b.h) + '">' + icon('calendar') + ' ' + esc(b.guest || b.code || b.h) + '</button><small>' + esc([pfDay(b.in) + ' → ' + pfDay(b.out), b.ch, b.code].filter(Boolean).join(' · ')) + '</small></p>';
    document.body.appendChild(box); tmCard.box = box; tmCard.on = el;
    const r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, under = r.bottom + 6 + h <= innerHeight - 8 || r.top - h - 6 < 8;
    box.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + scrollX + 'px'; box.style.top = (under ? r.bottom + 6 : r.top - h - 6) + scrollY + 'px';
  }
  document.addEventListener('mouseover', e => {
    if (!e.target.closest || !matchMedia('(hover: hover)').matches) return;
    const el = e.target.closest('[data-tmat]'); if (el || (tmCard.box && tmCard.box.contains(e.target))) clearTimeout(tmCard.gone);
    if (el && el !== tmCard.on) { clearTimeout(tmCard.wait); tmCard.wait = setTimeout(() => { if (el.matches(':hover')) tmOpen(el); }, 160); }
    else if (!el) { clearTimeout(tmCard.wait); if (tmCard.box && !tmCard.box.contains(e.target)) { clearTimeout(tmCard.gone); tmCard.gone = setTimeout(tmShut, 220); } }
  });
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-tmat]'); if (el && el.matches(':focus-visible')) tmOpen(el); else if (tmCard.box && !tmCard.box.contains(e.target)) tmShut(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tmCard.box) tmShut(); });
  // a task opens in its window over the page, which stays where it is: caught before the page's own handling of links follows it
  document.addEventListener('click', e => {
    const task = e.target.closest && e.target.closest('[data-tmtask]'); if (tmCard.box) setTimeout(tmShut, 0);
    if (!task || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); e.stopPropagation(); late('taskOpen', task.dataset.tmtask);
  }, true);
  document.addEventListener('change', e => { const k = (e.target.dataset || {}).tmset; if (!k) return; if (k === 'days') { tm.days = Number(e.target.value); return render(); } tm[k] = e.target.value; tmDraw(); });
  document.addEventListener('input', e => { if (e.target.id !== 'tmq') return; tm.q = e.target.value.trim(); tmDraw(); });

  // as a spreadsheet: the calendar as it stands, and every cleaning in it with its task and its guest (page/astable.js)
  asTable.taskmapper = () => { const r = tm.data, lines = r && $('tmout') ? r.lines.filter(l => tmFits(l)) : [], days = []; if (!lines.length) return []; for (let d = r.today; d <= r.to; d = pfShift(d, 1)) days.push(d); const of = k => menuSay('CheckoutColumns', k), its = k => menuSay('TasksSelected', k), at = v => (v ? (v.length > 10 ? { at: v.replace(' ', 'T') } : { day: v }) : ''), stay = k => menuSay('ReservationsFilters', k);
    const all = days.flatMap(d => lines.flatMap(l => (l.days[d] || []).filter(c => !c.kind).map(c => ({ l, d, c, t: c.task || {}, b: c.b }))));
    return [{ name: W('TaskMapper'), n: lines.length, rows: async () => lines, cols: [[of('listing'), l => [l.t, ...l.also]], ...menuPairs('CheckoutColumns').filter(([k]) => TM_SAYS[k]).map(([k]) => [of(k), l => l.names.filter(x => x.name[0] === TM_SAYS[k]).map(x => x.name)]), ...days.map(d => [tmDay(d), l => (l.days[d] || []).map(c => tmSaid(c, d))]), [of('task'), l => tmOwn(tmCells(l), false)]] },
      ...(all.length ? [{ name: Tx('SayEveryCleaning', "Every cleaning"), n: all.length, rows: async () => all, cols: [[Tx('SayCheckout', "Checkout"), x => ({ day: x.d })], [of('listing'), x => x.l.t], [Tx('SayHowItStands', "How it stands"), x => tmSaid(x.c, x.d)], [Tx('SayTask', "{Task}"), x => x.t.title], [its('state'), x => x.t.state && W(x.t.state)], [Tx('SayStart', "Start"), x => at(x.t.start)], [its('due'), x => at(x.t.due)], [its('people'), x => (x.t.people || []).map(p => p.name)], [Tx('SayGuest', "{Guest}"), x => x.b.guest], [Tx('SayCode', "Code"), x => x.b.code], [stay('in'), x => ({ day: x.b.in })], [stay('out'), x => ({ day: x.b.out })], [stay('channel'), x => x.b.ch]] }] : [])]; };
