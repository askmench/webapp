  /* ---------- Calendar (@calendar) ----------
     A month of every date that bears on the member: the dates on the links of their intents and of the intents that name them
     (a task's due date, when it may start, a date a form asked for), and the days they wrote intents. A day opens its list. */
  const pad = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  views.calendar = async () => {
    if (!ME) return signInFirst();
    document.title = W('calendar') + ' | ' + SITE.name;
    const sp = new URLSearchParams(location.search), today = ymd(new Date());
    // My Calendar and Multi Calendar: two tabs, for a member with a property Genie is on for. The tabs are the entities under
    // @CalendarKinds, in their followers' order, by their own names.
    if (sp.get('tab') === 'multi') return mcView('calendar', 'calendar', calKinds('MultiCalendar'));
    // Upcoming, past or all: every event is drawn whichever is chosen, and what the choice leaves aside is light gray (or
    // left out, as the member's settings say). The number on each choice is how many events it holds; Upcoming's is the
    // number beside Calendar in the left menu.
    const show = ['past', 'all'].includes(sp.get('show')) ? sp.get('show') : 'upcoming';
    // only the member's tasks (Calendar at the foot of Tasks' list, @TaskCalendar): the choice stays as they move through
    // the days, and Upcoming then says the number Tasks showed beside it
    const only = sp.get('only') === 'tasks' ? 'tasks' : '';
    // the member's settings come with the events; the first time, the view they open on is asked for first
    let set = cal.set || { weekStart: 0, opens: 'month', hour12: true, weekends: true, dayFrom: 7, past: 'gray', written: true, weekNumbers: false, chosen: {} };
    const view = ['month', 'week', 'day'].includes(sp.get('v')) ? sp.get('v') : set.opens;
    const dayAt = s => new Date(s + 'T12:00:00'), shift = (s, k) => { const d = dayAt(s); d.setDate(d.getDate() + k); return ymd(d); };
    let focus = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('d') || '') ? sp.get('d') : /^\d{4}-\d{2}$/.test(sp.get('m') || '') ? (sp.get('m') === today.slice(0, 7) ? today : sp.get('m') + '-01') : today;
    const weekOf = s => { const d = dayAt(s), back = (d.getDay() - set.weekStart + 7) % 7; return shift(s, -back); };
    const f = dayAt(focus), first = new Date(f.getFullYear(), f.getMonth(), 1);
    const from = view === 'month' ? weekOf(ymd(first)) : view === 'week' ? weekOf(focus) : focus;
    const count = view === 'month' ? 42 : view === 'week' ? 7 : 1, to = shift(from, count - 1);
    const r = await get('/api/calendar?from=' + from + '&to=' + to + '&show=' + show + '&today=' + today + '&mark=1' + (only ? '&only=' + only : ''));
    if (!r || !r.items) return appHead('calendar') + empty(Tx('SayTheCalendarCouldNotBeRead', "The {calendar} could not be read"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    // the member's own settings: read again only when they change the days asked for (the day weeks start on, or the view it opens on)
    if (r.settings && JSON.stringify(r.settings) !== JSON.stringify(set)) { const again = r.settings.weekStart !== set.weekStart || (!sp.get('v') && r.settings.opens !== view); cal.set = set = r.settings; if (again) return views.calendar(); }
    // what the choice leaves aside: gray, or left out
    const aside = x => show === 'all' ? false : show === 'upcoming' ? !!x.over : !x.over;
    const items = r.items.filter(x => (x.kind !== 'posted' || set.written) && !(set.past === 'hidden' && aside(x)));
    const byDay = new Map(), put = (d, x) => { if (!byDay.has(d)) byDay.set(d, { dates: [], posted: [] }); byDay.get(d)[x.kind === 'date' ? 'dates' : 'posted'].push(x); };
    for (const x of items) put(x.kind === 'date' ? x.date : ymd(new Date(x.at)), x);
    for (const v of byDay.values()) v.dates.sort((a, b) => (a.time || '').localeCompare(b.time || '') || (a.over - b.over));
    const pick = view === 'month' ? (/^\d{4}-\d{2}-\d{2}$/.test(sp.get('d') || '') ? sp.get('d') : focus) : focus;
    const at = (o = {}) => { const a = new URLSearchParams(); const v = o.v || view, d = o.d || focus, s = o.show === undefined ? show : o.show;
      if (v !== set.opens || o.v) a.set('v', v); a.set('d', d); if (s !== 'upcoming') a.set('show', s); if (only) a.set('only', only); return urlOf('calendar') + '?' + a; };
    const clock = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return set.hour12 ? ((h % 12) || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? ' am' : ' pm') : pad(h) + ':' + pad(m); };
    const hourName = h => set.hour12 ? ((h % 12) || 12) + (h < 12 ? ' am' : ' pm') : pad(h) + ':00';
    const hrefOf = p => p.task ? urlOf('tasks') + '?task=' + encodeURIComponent(p.hashtag) : '/' + p.hashtag;
    const named = p => p.closed ? '#' + esc(p.hashtag) : esc(p.title || '#' + p.hashtag);
    const dim = x => aside(x) ? ' gone' : '', evOf = x => x.event ? ' data-calev="' + esc(x.intent.hashtag) + '"' : '', kindOf = x => x.intent.task ? ' task' : x.event ? ' ev' : '';      // (an event of a connected calendar opens in a window: apps/44349.page.events.js)
    const span = x => clock(x.time) + (x.until ? ' – ' + clock(x.until) : '');
    const chip = (x, timed) => '<a class="cchip' + kindOf(x) + dim(x) + '"' + evOf(x) + ' href="' + esc(hrefOf(x.intent)) + '" title="' + esc(x.field.name + ': ' + (x.intent.title || '#' + x.intent.hashtag) + (aside(x) ? ' (' + (x.over ? Tx('SayOver7lys', "over") : Tx('SayStillToCome4inn', "still to come")) + ')' : '')) + '">' + (x.time && !timed ? '<b>' + esc(clock(x.time)) + '</b>' : '') + named(x.intent) + '</a>';
    const weekend = d => d.getDay() === 0 || d.getDay() === 6;
    const isoWeek = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const k = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - k); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 86400000 + 1) / 7); };
    const days = Array.from({ length: count }, (_, i) => dayAt(shift(from, i))).filter(d => set.weekends || view === 'day' || !weekend(d));
    const cols = view === 'day' ? 1 : set.weekends ? 7 : 5;
    let title, body;
    if (view === 'month') {
      title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      const cells = [], wk = set.weekNumbers;
      days.forEach((d, i) => {
        const key = ymd(d), v = byDay.get(key) || { dates: [], posted: [] }, out = d.getMonth() !== first.getMonth();
        if (wk && i % cols === 0) cells.push('<div class="cwn" aria-hidden="true">' + isoWeek(d) + '</div>');
        const gone = v.dates.length && v.dates.every(aside);
        cells.push('<div class="cday' + (out ? ' out' : '') + (key === today ? ' today' : '') + (key === pick ? ' on' : '') + (gone ? ' gone' : '') + ((i % cols) === cols - 1 ? ' last' : '') + '" role="gridcell">'
          + '<a class="cnum" data-keep href="' + esc(at({ v: 'month', d: key })) + '" aria-label="' + esc(d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })) + (v.dates.length ? Hx('SayDated58ym', ", {} dated", v.dates.length) : '') + '">' + d.getDate() + '</a>'
          + v.dates.slice(0, 3).map(x => chip(x)).join('') + (v.dates.length > 3 ? '<a class="cmore" data-keep href="' + esc(at({ v: 'day', d: key })) + '">' + Hx('SayMore4ihj', "{} more", v.dates.length - 3) + '</a>' : '')
          + (v.posted.length ? '<span class="cposted' + dim({ over: true }) + '" title="' + Hx('SayIntentsWritten5dkc', "{} {intents} written", v.posted.length) + '">' + Hx('SayWritten2opw', "{} written", v.posted.length) + '</span>' : '') + '</div>');
      });
      const heads = (wk ? '<div class="chead cwn" role="columnheader">' + Hx('SayWk', "Wk") + '</div>' : '') + days.slice(0, cols).map(d => '<div class="chead" role="columnheader">' + esc(d.toLocaleDateString(undefined, { weekday: 'short' })) + '</div>').join('');
      const sel = byDay.get(pick) || { dates: [], posted: [] };
      body = '<div class="cal"><div class="cmonth"><div class="cgrid" role="grid" aria-label="' + esc(title) + '" style="--cols:' + cols + (wk ? ';--wk:28px' : '') + '">' + heads + cells.join('') + '</div></div>' + calAgenda(pick, sel) + '</div>';
    } else {
      const d0 = days[0], dN = days[days.length - 1];
      title = view === 'day' ? d0.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
        : d0.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d0.getFullYear() === dN.getFullYear() ? {} : { year: 'numeric' }) }) + ' – '
          + (d0.getMonth() === dN.getMonth() ? dN.getDate() + ', ' + dN.getFullYear() : dN.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }));
      const start = set.dayFrom, hours = Array.from({ length: 24 - start }, (_, i) => start + i), hourOf = x => Math.max(start, Number((x.time || '0').slice(0, 2)) || 0);
      const head = '<div class="ctcorner"></div>' + days.map(d => { const key = ymd(d); return '<a class="cthead' + (key === today ? ' today' : '') + '" data-keep href="' + esc(at({ v: 'day', d: key })) + '"><small>' + esc(d.toLocaleDateString(undefined, { weekday: 'short' })) + '</small><b>' + d.getDate() + '</b></a>'; }).join('');
      const allDay = '<div class="cthour">' + Hx('SayAllDay', "All day") + '</div>' + days.map(d => { const v = byDay.get(ymd(d)) || { dates: [], posted: [] };
        return '<div class="ctcell callday">' + v.dates.filter(x => !x.time).map(x => chip(x)).join('') + (v.posted.length ? '<span class="cposted' + dim({ over: true }) + '">' + Hx('SayWritten2opw', "{} written", v.posted.length) + '</span>' : '') + '</div>'; }).join('');
      const rows = hours.map(h => '<div class="cthour">' + esc(hourName(h)) + '</div>' + days.map(d => { const v = byDay.get(ymd(d)) || { dates: [] }, here = v.dates.filter(x => x.time && hourOf(x) === h);
        return '<div class="ctcell' + (ymd(d) === today && new Date().getHours() === h ? ' now' : '') + '">' + here.map(x => view === 'day' ? calLine(x) : chip(x)).join('') + '</div>'; }).join('')).join('');
      body = '<div class="ctgrid' + (view === 'day' ? ' cdayv' : '') + '" role="grid" aria-label="' + esc(title) + '" style="--cols:' + days.length + '">' + head + allDay + rows + '</div>';
    }
    function calLine(x) {
      return '<a class="cline' + kindOf(x) + dim(x) + '"' + evOf(x) + ' href="' + esc(hrefOf(x.intent)) + '"><b>' + esc(span(x)) + '</b><span>' + named(x.intent) + '</span><small>' + esc(x.field.name) + '</small></a>';
    }
    function calAgenda(day, sel) {
      const d = dayAt(day);
      return '<section class="cagenda" aria-live="polite"><h2><a data-keep href="' + esc(at({ v: 'day', d: day })) + '">' + esc(d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + '</a></h2>'
        + (sel.dates.length || sel.posted.length ? '<ul>' + sel.dates.map(x => '<li class="' + dim(x).trim() + '"><span class="ctime">' + esc(span(x) || Tx('SayAllDay', "All day")) + '</span><a' + evOf(x) + ' href="' + esc(hrefOf(x.intent)) + '">' + (x.intent.task ? icon('list-check') : x.event ? icon('calendar') : icon('hashtag')) + '<span><b>' + named(x.intent) + '</b><small>' + esc(x.field.name) + '</small></span></a></li>').join('')
            + sel.posted.map(x => '<li class="wrote' + dim({ over: true }) + '"><span class="ctime">' + esc(clock(new Date(x.at).toTimeString().slice(0, 5))) + '</span><a href="/' + esc(x.intent.hashtag) + '">' + icon('feather') + '<span><b>' + named(x.intent) + '</b><small>' + Hx('SayYouWroteIt', "You wrote it") + '</small></span></a></li>').join('') + '</ul>'
          : '<p class="dim">' + Hx('SayNothingOnThisDay7r0e', "Nothing on this day.") + '</p>') + '</section>';
    }
    const step = view === 'month' ? (k => { const d = new Date(first); d.setMonth(d.getMonth() + k); return ymd(d); }) : view === 'week' ? (k => shift(focus, 7 * k)) : (k => shift(focus, k));
    const c = r.counts || { upcoming: 0, past: 0, all: 0 };
    const choice = (k, label) => '<a data-keep href="' + esc(at({ show: k })) + '"' + (show === k ? ' aria-current="page"' : '') + '><span>' + label + '<i>' + n(c[k]) + '</i></span></a>';
    // Upcoming, Past, All: the entities under @CalendarShow, in their followers' order, by their own names
    const shows = '<nav class="tabs cshow" aria-label="' + esc(W('CalendarShow') || Tx('SayWhichEvents', "Which events")) + '">' + inOrder('CalendarShow', [['upcoming', 'CalendarUpcoming', () => Tx('SayUpcoming', "Upcoming")], ['past', 'CalendarPast', () => Tx('SayPast', "Past")], ['all', 'CalendarAll', () => Tx('SayAll', "All")]], x => x[1]).map(([k, h, said]) => choice(k, esc(W(h) || said()))).join('') + '</nav>';
    // Month, Week, Day: the entities under @CalendarViews, in their followers' order, by their own names
    const VIEWS = [['month', 'CalendarMonthView'], ['week', 'CalendarWeekView'], ['day', 'CalendarDayView']];
    const views_ = '<span class="cviews" role="group" aria-label="' + esc(W('CalendarViews')) + '">' + inOrder('CalendarViews', VIEWS, x => x[1]).map(([v, h]) => '<a data-keep class="pfchip' + (view === v ? ' on' : '') + '" href="' + esc(at({ v, d: focus })) + '"' + (view === v ? ' aria-current="page"' : '') + '>' + esc(W(h)) + '</a>').join('') + '</span>';
    const nav = '<span class="cnav"><a class="btn line small" data-keep href="' + esc(at({ d: step(-1) })) + '" aria-label="' + Hx('SayEarlier', "Earlier") + '">' + icon('chevron-left') + '</a><a class="btn line small" data-keep href="' + esc(at({ d: today })) + '">' + Hx('SayToday', "Today") + '</a><a class="btn line small" data-keep href="' + esc(at({ d: step(1) })) + '" aria-label="' + Hx('SayLater', "Later") + '">' + icon('chevron-right') + '</a>'
      + (r.own ? '<button type="button" class="btn small" data-calnew="' + esc(pick) + '" aria-label="' + Hx('SayNewEvent', "New event") + '" title="' + Hx('SayNewEvent', "New event") + '">' + icon('plus') + '</button>' : '')
      + '<button type="button" class="btn line small" data-calset aria-expanded="' + !!cal.open + '" aria-label="' + esc(W('CalendarSettings')) + '" title="' + esc(W('CalendarSettings')) + '">' + icon('gear') + '</button></span>';
    if (r.multi !== undefined) cal.multi = !!r.multi; cal.connected = !!r.connected;
    const onlyBar = only ? '<p class="conly">' + pic('TaskCalendar', 'calendar') + '<span>' + Hx('SayOnlyYourOwnOpenTasks', "Only your own open {tasks}") + '</span><a data-keep href="' + esc(urlOf('calendar') + (location.search ? '?' + (a => { a.delete('only'); return a; })(new URLSearchParams(location.search)) : '')) + '">' + Hx('SayShowEverything', "Show everything") + '</a><a href="' + esc(urlOf('tasks')) + '">' + esc(W('tasks')) + '</a></p>' : '';
    return appHead('calendar', nav) + (cal.multi ? calKinds('MyCalendar') : '') + onlyBar + shows + (cal.open ? calSettings() : '') + '<div class="cbar"><h2 class="ctitle">' + esc(title) + '</h2>' + views_ + '</div>' + body;
  };
  // the member's calendar settings: each setting under @CalendarSettings, its choices under it, in their followers' order
  const cal = { set: null, open: false, multi: false };
  const calKinds = on => '<nav class="tabs ckinds" aria-label="' + esc(W('CalendarKinds')) + '">' + inOrder('CalendarKinds', [['MyCalendar', urlOf('calendar')], ['MultiCalendar', urlOf('calendar') + '?tab=multi']], x => x[0])
    .map(([h, href]) => '<a href="' + esc(href) + '"' + (on === h ? ' aria-current="page"' : '') + '><span>' + esc(W(h)) + '</span></a>').join('') + '</nav>';
  const CAL_SETTINGS = [['CalendarWeekStarts', ['CalendarWeekStartsSunday', 'CalendarWeekStartsMonday', 'CalendarWeekStartsSaturday']], ['CalendarOpensOn', ['CalendarOpensMonth', 'CalendarOpensWeek', 'CalendarOpensDay']],
    ['CalendarTimeFormat', ['CalendarTime12Hour', 'CalendarTime24Hour']], ['CalendarWeekends', ['CalendarWeekendsShown', 'CalendarWeekendsHidden']], ['CalendarDayStartsAt', ['CalendarDayFromMidnight', 'CalendarDayFrom6', 'CalendarDayFrom7', 'CalendarDayFrom8', 'CalendarDayFrom9']],
    ['CalendarPastEvents', ['CalendarPastGray', 'CalendarPastHidden']], ['CalendarWrittenPosts', ['CalendarWrittenShown', 'CalendarWrittenHidden']], ['CalendarWeekNumbers', ['CalendarWeekNumbersHidden', 'CalendarWeekNumbersShown']]];
  function calSettings() {
    const chosen = (cal.set && cal.set.chosen) || {};
    return '<section class="csets" aria-label="' + esc(W('CalendarSettings')) + '"><h2>' + esc(W('CalendarSettings')) + '</h2><div class="csetgrid">'
      + inOrder('CalendarSettings', CAL_SETTINGS, x => x[0]).map(([h, cs]) => '<label><span>' + esc(W(h)) + '</span><select data-calsetting="' + h + '">'
        + inOrder(h, cs).map(c => '<option value="' + c + '"' + (chosen[h] === c ? ' selected' : '') + '>' + esc(W(c)) + '</option>').join('') + '</select></label>').join('')
      + '</div><p class="hint">' + Hx('SayTheseAreYoursAloneEachIsSavedAsSoonAsYouChoo9f7b', "These are yours alone. Each is saved as soon as you choose it.")
      + (ME && ME.admin && !cal.connected ? ' ' + Hx('SayConnectYourGoogleCalendarInAndItsEventsShowH5g8t', "Connect your {Google Calendar} in {}, and its events show here.", '<a class="u" href="' + urlOf('pms') + '">' + esc(W(APP_VIEWS.pms)) + '</a>') : '') + '</p></section>';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-calset]'); if (!b) return; e.preventDefault(); cal.open = !cal.open; render(); });
  document.addEventListener('change', async e => {
    const s = e.target.closest && e.target.closest('[data-calsetting]'); if (!s) return;
    s.disabled = true;
    const r = await post('/api/calendar/settings', { setting: s.dataset.calsetting, choice: s.value }).catch(() => null);
    s.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    cal.set = r.settings; toast(Tx('SaySaved', "Saved"));
    // the view it opens on is the view now, unless one was asked for
    if (s.dataset.calsetting === 'CalendarOpensOn') { const a = new URLSearchParams(location.search); a.delete('v'); history.replaceState(null, '', location.pathname + (a.toString() ? '?' + a : '')); }
    render();
  });
