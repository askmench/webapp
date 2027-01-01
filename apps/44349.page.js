  /* ---------- Calendar (@calendar), an app by itself and a tab of Tasks ----------
     By itself, every date that bears on the member: the dates on the links of their intents and of the intents that name them, the events of a calendar they connected, and the days they
     wrote intents. In Tasks, and by itself where they choose so (?only=tasks), their own open tasks alone: the ones Tasks lists as theirs to do, by when they are due and when they may
     start, the ones overdue in red. A day opens its list. What has a start and an end within a day (a task that is due hours after it may start, an event) is one block over its hours. */
  const pad = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  views.calendar = async () => {
    if (!ME) return signInFirst();
    document.title = W('calendar') + ' | ' + SITE.name;
    const sp = new URLSearchParams(location.search), today = ymd(new Date());
    // which calendar: of the tasks alone, in Tasks; else one of the two choices under @CalendarKinds
    const alone = !overOf('calendar'), of = !alone || sp.get('only') === 'tasks' ? 'tasks' : 'all', only = of === 'tasks' ? of : '';
    // Of everything, upcoming, past or all: every event is drawn whichever is chosen, and what the choice leaves aside is light gray (or
    // left out, as the member's settings say). The number on each choice is how many events it holds. Of the tasks, all: each is still to be done
    const show = only ? 'all' : ['past', 'all'].includes(sp.get('show')) ? sp.get('show') : 'upcoming';
    // the member's settings come with the events; the first time, the view they open on is asked for first
    let set = cal.set || { weekStart: 0, opens: 'week', hour12: true, weekends: true, dayFrom: 7, past: 'gray', written: true, weekNumbers: false, chosen: {} };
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
    const at = (o = {}) => { const v = o.v || view, k = o.of || of, s = o.show || (k === of ? show : 'upcoming'); return appOn('calendar', '', { only: alone && k !== 'all' ? k : '', v: v !== set.opens || o.v ? v : '', d: o.d || focus, show: k === 'all' && s !== 'upcoming' ? s : '' }); };
    const clock = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return set.hour12 ? ((h % 12) || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? '\u00a0am' : '\u00a0pm') : pad(h) + ':' + pad(m); };
    const hourName = h => set.hour12 ? ((h % 12) || 12) + (h < 12 ? ' am' : ' pm') : pad(h) + ':00';
    const hrefOf = p => p.task ? appOn('tasks', p.hashtag) : '/' + p.hashtag;
    const named = p => p.closed ? '#' + esc(p.hashtag) : esc(p.title || '#' + p.hashtag);
    const dim = x => only ? (x.over ? ' late' : '') : aside(x) ? ' gone' : '', evOf = x => x.event || x.intent.task ? ' data-cal' + (x.event ? 'ev' : 'task') + '="' + esc(x.intent.hashtag) + '"' : '', kindOf = x => x.intent.task ? ' task' : x.event ? ' ev' : '';      // (a task opens in its window over the calendar, and so does an event of a connected calendar: apps/44349.page.events.js)
    // its hours: as a clock says them, from one to the other (the whole of it, though midnight lies between), and as short as the list of tasks does, "11a–4p"
    const hoursOf = x => x.starts ? [x.starts, x.ends].map(v => v.slice(11)) : [x.time, x.until], span = x => { const [a, z] = hoursOf(x); return clock(a) + (z ? ' – ' + clock(z) : ''); };
    const brief = t => { const [h, m] = t.split(':').map(Number); return (set.hour12 ? (h % 12) || 12 : h) + (m ? ':' + pad(m) : '') + (set.hour12 ? (h < 12 ? 'a' : 'p') : ''); }, inBrief = x => hoursOf(x).map(brief).join('–');
    const says = x => esc((x.starts ? W('StartAfter') + ': ' + whenSays(whenOf(x.starts)) + '\n' + W('DueDate') + ': ' + whenSays(whenOf(x.ends)) + '\n' : x.field.name + ': ') + (x.intent.title || '#' + x.intent.hashtag) + (only ? (x.over ? ' (' + Tx('SayOverdue1zr5', "overdue") + ')' : '') : aside(x) ? ' (' + (x.over ? Tx('SayOver7lys', "over") : Tx('SayStillToCome4inn', "still to come")) + ')' : ''));
    const link = x => evOf(x) + ' href="' + esc(hrefOf(x.intent)) + '" title="' + says(x) + '"', begins = x => x.intent.task && low(x.field.handle) === low(H('StartAfter')) ? pic('StartAfter', 'clock') : '';      // (a task that is due on another day, or on none: its start wears the mark it has in the list)
    const chip = (x, timed) => '<a class="cchip' + kindOf(x) + dim(x) + '"' + link(x) + '>' + (x.time && !timed ? '<b>' + esc(x.until ? inBrief(x) : clock(x.time)) + '</b>' : '') + begins(x) + named(x.intent) + '</a>';
    const weekend = d => d.getDay() === 0 || d.getDay() === 6;
    const isoWeek = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const k = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - k); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 86400000 + 1) / 7); };
    const days = Array.from({ length: count }, (_, i) => dayAt(shift(from, i))).filter(d => set.weekends || view === 'day' || !weekend(d));
    const cols = view === 'day' ? 1 : set.weekends ? 7 : 5, small = innerWidth <= 700, fit = small && view === 'week';      // (fit: the week of a phone, which is on the screen whole: calFit)
    // where a box of the week or the day stands: the rows of its grid are quarters of an hour (calBoxes), under the days and what lasts a whole day; and beside which others
    const spot = (a, z, c, b, more = '') => ' style="grid-area:' + (3 + a) + '/' + (2 + c) + '/' + (3 + z) + (b && b.of > 1 ? ';--k:' + b.lane + ';--of:' + b.of + ';--w:' + b.wide : '') + more + '"';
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
      body = '<div class="cgrid" role="grid" aria-label="' + esc(title) + '" style="--cols:' + cols + (wk ? ';--wk:28px' : '') + '">' + heads + cells.join('') + '</div>' + calAgenda(pick, sel);
    } else {
      const d0 = days[0], dN = days[days.length - 1];
      const year = { year: 'numeric' }, short = { month: 'short', day: 'numeric' }, spelled = (d, o) => d.toLocaleDateString(undefined, o);      // (a phone has no room for the year, nor for a day in full)
      title = view === 'day' ? spelled(d0, small ? { weekday: 'short', ...short } : { weekday: 'long', month: 'long', day: 'numeric', ...year })
        : spelled(d0, { ...short, ...(small || d0.getFullYear() === dN.getFullYear() ? {} : year) }) + ' – ' + (d0.getMonth() === dN.getMonth() ? dN.getDate() + (small ? '' : ', ' + dN.getFullYear()) : spelled(dN, { ...short, ...(small ? {} : year) }));
      // the hours: from the one the member's day starts at to the end of it; on a phone to eight in the evening, and as much later as something is there
      const timed = days.flatMap(d => (byDay.get(ymd(d)) || { dates: [] }).dates).filter(x => x.time), late = x => (x.until ? Math.ceil(Number(x.until.slice(0, 2)) + Number(x.until.slice(3)) / 60) : Number(x.time.slice(0, 2)) + 1);
      const start = set.dayFrom, end = fit ? Math.min(24, Math.max(20, start + 4, days.some(d => ymd(d) === today) ? new Date().getHours() + 1 : 0, ...timed.map(late))) : 24, hours = Array.from({ length: end - start }, (_, i) => start + i);
      const head = '<div class="ctcorner"></div>' + days.map(d => { const key = ymd(d); return '<a class="cthead' + (key === today ? ' today' : '') + '" data-keep href="' + esc(at({ v: 'day', d: key })) + '"><small>' + esc(d.toLocaleDateString(undefined, { weekday: 'short' })) + '</small><b>' + d.getDate() + '</b></a>'; }).join('');
      const more = d => (fit ? '<a class="cmore" data-keep hidden href="' + esc(at({ v: 'day', d: ymd(d) })) + '"></a>' : '');      // (how many more there are than a phone has room for)
      const allDay = '<div class="cthour">' + Hx('SayAllDay', "All day") + '</div>' + days.map(d => { const v = byDay.get(ymd(d)) || { dates: [], posted: [] };
        return '<div class="ctcell callday">' + v.dates.filter(x => !x.time).map(x => chip(x)).join('') + more(d) + (v.posted.length ? '<span class="cposted' + dim({ over: true }) + '">' + Hx('SayWritten2opw', "{} written", v.posted.length) + '</span>' : '') + '</div>'; }).join('');
      const boxes = days.map(d => calBoxes((byDay.get(ymd(d)) || { dates: [] }).dates, start, x => kindOf(x) + dim(x)));
      const rows = hours.map((h, i) => '<div class="cthour"' + spot(i * 4, i * 4 + 4, -1) + '>' + esc(fit ? brief(pad(h) + ':00') : hourName(h)) + '</div>' + days.map((d, c) => { const b = boxes[c].find(b => b.hour === h), now = ymd(d) === today && new Date().getHours() === h;
        return '<div class="ctcell' + (now ? ' now" data-calnow="' + h : '') + '"' + spot(i * 4, i * 4 + 4, c, b, now ? ';--at:' + calAt() : '') + '>' + (b ? b.items.map(x => view === 'day' ? calLine(x) : chip(x)).join('') + more(d) : '') + '</div>'; }).join('')
        + boxes.map((bs, c) => bs.filter(b => b.hour === undefined && Math.floor(b.a / 4) === i).map(b => calBlock(b, c)).join('')).join('')).join('');
      body = '<div class="ctgrid' + (view === 'day' ? ' cdayv' : fit ? ' cfit' : '') + '" role="grid" aria-label="' + esc(title) + '" style="--cols:' + days.length + (fit ? ';grid-template-rows:auto var(--whole,120px) repeat(' + hours.length * 4 + ',minmax(0,1fr))' : '') + '">' + head + allDay + rows + '</div>';
      if (fit) ready = calFit;
    }
    // one block over its hours: of one task or event, the whole of it to be pressed; of several with the very same hours, a line for each, and their number, which leads to the day
    function calBlock(b, c) {
      const x = b.items[0], many = b.items.length > 1, lines = Math.floor(((b.z - b.a) * 11 - 6) / 16) - 1, where = spot(b.a, b.z, c, b, lines > 0 && !fit ? ';--l:' + lines : ''), is = 'cblock' + kindOf(x) + dim(x), hrs = esc(fit || (b.wide < b.of && (view !== 'day' || small)) ? inBrief(x) : span(x));      // (lines: how many of its title there is room for, under its hours)
      return !many ? '<a class="' + is + (lines > 0 || fit ? '' : ' low') + '"' + where + link(x) + '><b>' + hrs + '</b><span>' + named(x.intent) + '</span></a>'
        : '<div class="' + is + ' many"' + where + '><a class="cbh" data-keep href="' + esc(at({ v: 'day', d: ymd(days[c]) })) + '"><b>' + hrs + '</b> <i>' + n(b.items.length) + '</i></a>' + b.items.map(x => chip(x, true)).join('') + '</div>';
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
    const c = r.counts || { upcoming: 0, past: 0, all: 0 }, pressed = on => (on ? ' on" aria-current="page"' : '"'), chips = (cls, menu, list) => '<span class="pfchips ' + cls + '" role="group" aria-label="' + esc(W(menu)) + '">' + list.join('') + '</span>';
    // which calendar; how many tasks are still to come and how many are overdue, or which of the events; and what is done here: a task or an event on the day chosen, and the settings
    const kinds = !alone ? '' : chips('ckinds', 'CalendarKinds', menuPairs('CalendarKinds').map(([k, name]) => '<a data-keep class="pfchip' + pressed(k === of) + ' href="' + esc(at({ of: k })) + '">' + name + '</a>'));
    const sum = only ? '<span class="pfsum">' + Hx('SayToCome2f3y', "{} to come", '<b>' + n(c.upcoming) + '</b>') + (c.past ? ' · <span class="late">' + Hx('SayOverdue1r1e', "{} overdue", '<b>' + n(c.past) + '</b>') + '</span>' : '') + '</span>'
      : chips('cshow', 'CalendarShow', menuPairs('CalendarShow').map(([k, name]) => '<a data-keep class="pfchip' + pressed(k === show) + ' href="' + esc(at({ show: k })) + '">' + name + ' <i>' + n(c[k]) + '</i></a>'));
    const adds = only ? taskNew(pick) : r.own ? '<button type="button" class="btn small" data-calnew="' + esc(pick) + '" aria-label="' + Hx('SayNewEvent', "New event") + '" title="' + Hx('SayNewEvent', "New event") + '">' + icon('plus') + '</button>' : '';
    const does = '<span class="cnav">' + (alone ? adds : '') + '<button type="button" class="btn line small" data-calset aria-expanded="' + !!cal.open + '" aria-label="' + esc(W('CalendarSettings')) + '" title="' + esc(W('CalendarSettings')) + '">' + icon('gear') + '</button></span>';
    const go$ = (d, name, ic) => '<a class="btn line small" data-keep href="' + esc(at({ d })) + '" aria-label="' + name + '" title="' + name + '">' + icon(ic) + '</a>', views_ = chips('cviews', 'CalendarViews', menuPairs('CalendarViews').map(([v, name]) => '<a data-keep class="pfchip' + pressed(v === view) + ' href="' + esc(at({ v, d: focus })) + '">' + name + '</a>'));
    cal.connected = !!r.connected;
    return (alone ? appHead('calendar', does) + '<div class="tabbar2">' + kinds + sum + '</div>' : appHead('calendar', '', adds)) + (cal.open ? calSettings() : '') + '<div class="cbar"><h2 class="ctitle">' + esc(title) + '</h2><span class="cstep">' + go$(step(-1), Hx('SayEarlier', "Earlier"), 'chevron-left') + '<a class="btn line small" data-keep href="' + esc(at({ d: today })) + '">' + Hx('SayToday', "Today") + '</a>' + go$(step(1), Hx('SayLater', "Later"), 'chevron-right') + '</span>' + (alone ? '' : sum) + views_ + (alone ? '' : does) + '</div>' + body;
  };
  // What has an hour, of one day, as boxes on a grid whose rows are quarters of an hour from the hour `first` on. What has a start and an end is a box over its hours (`same` says what else has to be alike for
  // two of the very same hours to share it); what has one hour alone is in the box of that hour. a and z: the rows it begins and ends at, two of them at the least. Boxes at the same time stand side by side:
  // `lane` of `of`, and as `wide` as many of those lanes as are free beside it
  function calBoxes(list, first, same) {
    const rows = (24 - first) * 4, by = new Map(), mins = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)), row = m => (m - first * 60) / 15;
    for (const x of list) {
      if (!x.time) continue;
      const hour = x.until ? undefined : Math.max(first, Number(x.time.slice(0, 2))), key = x.until ? (x.starts || x.time) + '–' + (x.ends || x.until) + same(x) : hour, z = Math.min(rows, Math.max(2, Math.ceil(row(x.until ? mins(x.until) : hour * 60 + 60))));
      if (!by.has(key)) by.set(key, { hour, z, a: Math.max(0, Math.min(z - 2, Math.floor(row(x.until ? mins(x.time) : hour * 60)))), items: [] });
      by.get(key).items.push(x);
    }
    const all = [...by.values()].sort((p, q) => p.a - q.a || q.z - p.z); let beside = [], end = 0;
    const shut = () => { const of = 1 + Math.max(...beside.map(b => b.lane)); for (const b of beside) { b.of = of; b.wide = 1; while (b.lane + b.wide < of && !beside.some(o => o.lane === b.lane + b.wide && o.a < b.z && o.z > b.a)) b.wide++; } beside = []; end = 0; };
    for (const b of all) { if (beside.length && b.a >= end) shut(); b.lane = 0; while (beside.some(o => o.lane === b.lane && o.z > b.a)) b.lane++; beside.push(b); end = Math.max(end, b.z); }
    if (beside.length) shut();
    return all;
  }
  /* On a phone the whole week is on the screen: its grid is as high as what the page leaves it (--from), what has no hour has up to two fifths of that, and more where few things have one, and the title of everything is written as far as there is
     room. What is higher than it is wide is written downwards, in two lines at the most; a day with more than fit says how many more, and that leads to the day. Measured once it is drawn, and again as the phone is turned */
  function calFit() {
    const g = document.querySelector('.cfit'); if (!g) return;
    const one = g.querySelector('.cchip, .cblock > span'), LINE = (one && parseFloat(getComputedStyle(one).lineHeight)) || 11, chips = c => c.getElementsByClassName('cchip'), cells = [...g.getElementsByClassName('ctcell')].filter(c => chips(c).length), whole = cells.filter(c => c.matches('.callday')), most = Math.max(0, ...whole.map(c => chips(c).length)), timed = cells.length - whole.length + g.getElementsByClassName('cblock').length;
    g.style.setProperty('--from', Math.ceil(g.getBoundingClientRect().top + scrollY) + 'px');
    g.style.setProperty('--whole', Math.round(Math.min(most ? most * (3 * LINE + 1) + 4 : 16, (g.clientHeight - g.firstElementChild.offsetHeight) * (timed > 3 ? .4 : timed ? .55 : .7))) + 'px');
    const fits = (room, each) => Math.max(0, Math.floor(room / each + .08)), rooms = cells.map(c => c.clientHeight - 2), blocks = [...g.getElementsByClassName('cblock')].map(b => [b, b.offsetWidth, b.offsetHeight]);
    cells.forEach((c, i) => {
      const all = [...chips(c)], least = c.matches('.callday') ? 2 : 1, more = c.querySelector('.cmore'); let lines = Math.min(4, fits(rooms[i] / all.length - 1, LINE)), shown = all.length;      // (the name of a day's task in one short line says nothing)
      if (lines < least) { lines = least; shown = Math.min(all.length, fits(rooms[i] + 1 - LINE, lines * LINE + 1)); }
      c.style.setProperty('--l', lines); all.forEach((x, k) => { x.hidden = k >= shown; }); more.hidden = shown === all.length; more.textContent = '+' + n(all.length - shown); more.setAttribute('aria-label', Tx('SayMore4ihj', "{} more", n(all.length - shown)));
    });
    for (const [b, w, h] of blocks) { b.classList.toggle('cup', h > w * 1.2); b.classList.toggle('cthin', w < 36); b.style.setProperty('--l', Math.max(1, fits(h - (w < 36 ? 2 : LINE + 2), LINE))); }
  }
  let calWas = innerWidth <= 700; window.addEventListener('resize', () => { const now = innerWidth <= 700, other = now !== calWas; calWas = now; if (other && route()[0] === 'calendar') render(); else calFit(); });
  // The line of now stands where the minute is in the box of its hour, and moves on while the page is open
  const calAt = () => Math.round(new Date().getMinutes() / 0.6);
  setInterval(() => { const b = !document.hidden && document.querySelector('[data-calnow]'); if (!b) return; if (Number(b.dataset.calnow) === new Date().getHours()) b.style.setProperty('--at', calAt()); else if (route()[0] === 'calendar') render(); }, 60000);
  // the member's calendar settings: each setting under @CalendarSettings, its choices under it
  function calSettings() {
    const chosen = (cal.set && cal.set.chosen) || {};
    return '<section class="csets" aria-label="' + esc(W('CalendarSettings')) + '"><h2>' + esc(W('CalendarSettings')) + '</h2><div class="csetgrid">'
      + menuChoices('CalendarSettings').map(s => '<label><span>' + esc(s.name) + '</span><select data-calsetting="' + esc(s.key) + '">'
        + s.kids.filter(c => c.key !== undefined).map(c => '<option value="' + esc(c.key) + '"' + (chosen[s.key] === c.key ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></label>').join('')
      + '</div><p class="hint">' + Hx('SayTheseAreYoursAloneEachIsSavedAsSoonAsYouChoo9f7b', "These are yours alone. Each is saved as soon as you choose it.")
      + (given('MayConnectApps') && !cal.connected ? ' ' + Hx('SayConnectYourGoogleCalendarInAndItsEventsShowH5g8t', "Connect your {Google Calendar} in {}, and its events show here.", '<a class="u" href="' + urlOf('pms') + '">' + esc(W(APP_VIEWS.pms)) + '</a>') : '') + '</p></section>';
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
    if (s.dataset.calsetting === 'opens') { const a = new URLSearchParams(location.search); a.delete('v'); history.replaceState(null, '', location.pathname + '?' + a); }
    render();
  });
