  /* Workload (apps/11662710.js), a tab of Tasks: a line for each person, with what is late, what is open, and for each of seven days how many tasks are due and how long they take. A bar under a day says how much of a day's work that is, red where it is more
     than one. `open`: whose line is open, '' for the one of what nobody has. A press on somebody opens what stands behind their line, and a press on a day what is due then; the days they are off are said there too. A cleaning that is due on a day off goes to somebody else by itself, and its people change here as it does */
  const wl = { from: '', got: null, at: 0, data: null, open: null, day: '', off: false }, wlOn = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10), wlAsk = () => '/api/workload' + (wl.from ? '?from=' + wl.from : '');
  const wlSays = (d, how) => new Date(d + 'T12:00:00').toLocaleDateString(undefined, how), wlDate = d => wlSays(d, { weekday: 'short', month: 'short', day: 'numeric' }), wlTime = min => (!min ? '' : min % 60 ? spanOf(min * 60) : Tx('SayH7zlk', "{}h", min / 60)), wlMany = k => (k === 1 ? Tx('Say1Task5avy', "1 {task}") : Tx('SayTasks3pk6', "{} {tasks}", n(k)));
  const wlTimes = x => (x.week !== undefined ? Tx('SayEvery0rn0', "Every {}", wlSays(wlOn('2027-01-03', x.week), { weekday: 'long' })) : x.from === x.to ? wlDate(x.from) : wlDate(x.from) + ' – ' + wlDate(x.to));
  // one day of somebody: how many are due, how long they take, and how full that makes it
  function wlDay(d, i, who) {
    const day = wl.data.days[i], full = d.min / wl.data.most, over = full > 1 || (d.off && d.n > 0), on = wl.open === who && wl.day === day;
    return '<button type="button" class="wlday' + (d.off ? ' off' : '') + (over ? ' over' : '') + (day === wl.data.today ? ' today' : '') + '" data-wlday="' + day + '" aria-pressed="' + on + '" aria-label="' + esc([wlDate(day), d.off ? Tx('SayOffThatDay7s93', "off that day") : '', wlMany(d.n), wlTime(d.min)].filter(Boolean).join(', ')) + '">'
      + (d.n ? '<b>' + n(d.n) + '</b><small>' + esc(wlTime(d.min)) + '</small>' : d.off ? '' : '<i>·</i>') + (d.off ? '<em>' + Hx('SayOff', "Off") + '</em>' : '') + (d.min ? '<span class="wlbar" style="--w:' + Math.min(100, Math.round(full * 100)) + '%"></span>' : '') + '</button>';
  }
  const wlSum = u => [u.late ? '<b class="wllate">' + Hx('SayLate7qry', "{} late", n(u.late)) + '</b>' : '', Hx('SayOpen33lc', "{} open", n(u.open)), u.unseen ? Hx('SayNotOpened32gv', "{} not opened", n(u.unseen)) : '', u.minutes ? esc(Tx('SayTheseDays3w5d', "{} these days", wlTime(u.minutes))) : ''].filter(Boolean).join(' · ');
  const wlLine = (u, who) => '<li data-key="wl-' + esc(who) + '" data-wl="' + esc(who) + '"' + (wl.open === who ? ' class="on"' : '') + '><div class="wlrow"><button type="button" class="wlwho" data-wlopen aria-expanded="' + (wl.open === who) + '">' + (who ? avatar({ cover: u.cover, name: u.t }, 's') : '<i class="wlnone">' + icon('user') + '</i>') + '<span><b>' + esc(who ? u.t : Tx('SayNobodyHasTakenTheseYet', "Nobody has taken these yet")) + '</b><small>' + wlSum(u) + '</small>' + (u.now ? '<small class="wlnow">' + icon('stopwatch') + ' ' + esc(Tx('SayOnSince87yt', "On {} since {}", u.now.t || '#' + u.now.h, stepAt(u.now.since))) + '</small>' : '') + '</span></button><div class="wldays">' + u.days.map((d, i) => wlDay(d, i, who)).join('') + '</div></div>' + (wl.open === who ? wlOpen(u, who) : '') + '</li>';
  // what stands behind a line: the tasks that are late and those of these days, or of one of them, and when they are off
  function wlOpen(u, who) {
    const groups = new Map();
    for (const t of wl.data.tasks) {
      if (who ? !t.who.includes(who) : t.who.length) continue;
      const k = t.late ? '' : t.due.slice(0, 10);
      if (wl.day && k !== wl.day) continue;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(t);
    }
    const row = t => '<li><a href="' + esc(appOn('tasks', t.h)) + '" data-wltask="' + esc(t.h) + '"><b>' + esc(t.t || '#' + t.h) + '</b><small>' + esc([t.late ? wlDate(t.due.slice(0, 10)) : [t.start && t.start.slice(0, 10) === t.due.slice(0, 10) ? rowTime(t.start) : '', rowTime(t.due)].filter(Boolean).join('–'), wlTime(t.min), menuSay('TaskStatus', t.state), t.s].filter(Boolean).join(' · ')) + '</small></a></li>';
    return '<div class="wlmore">' + (who && u.may !== undefined ? wlOff(u) : '') + ([...groups].map(([d, list]) => '<h3' + (d ? '' : ' class="wllate"') + '>' + (d ? esc(wlDate(d)) : Hx('SayLate', "Late")) + '</h3><ul>' + list.map(row).join('') + '</ul>').join('') || '<p class="dim">' + (wl.day ? Hx('SayNothingIsDueOn3mjm', "Nothing is due on {}.", esc(wlDate(wl.day))) : Hx('SayNothingIsLateOrDueOnTheseDays6yak', "Nothing is late, or due on these days.")) + '</p>') + '</div>';
  }
  // the days somebody is off: what is said, and where the reader says more
  function wlOff(u) {
    const list = [...u.off].sort((a, b) => (a.from || '9').localeCompare(b.from || '9') || (a.week + 6) % 7 - (b.week + 6) % 7), week = k => list.find(x => x.week === k), day = wl.day || wl.data.today, names = [1, 2, 3, 4, 5, 6, 0];
    return '<details class="wloff"' + (wl.off ? ' open' : '') + '><summary><b>' + esc(W('DaysOff')) + '</b> <span>' + (u.off.length ? esc(list.map(wlTimes).join(' · ')) : Hx('SayNone', "None")) + '</span></summary>'
      + (u.off.some(x => x.week === undefined) ? '<p class="wlchips">' + list.filter(x => x.week === undefined).map(x => '<span>' + esc(wlTimes(x)) + (x.mine ? '<button type="button" data-wlback="' + esc(wlKey(x)) + '" aria-label="' + esc(Tx('SayTakeBack7x58', "Take back {}", wlTimes(x))) + '">' + icon('times') + '</button>' : '') + '</span>').join('') + '</p>' : '')
      + '<form class="wlform" data-wladd><label>' + Hx('SayFrom', "From") + ' <input class="field" type="date" name="from" value="' + day + '" min="' + wl.data.today + '" required></label><label>' + Hx('SayTo', "To") + ' <input class="field" type="date" name="to" value="' + day + '" min="' + wl.data.today + '" required></label><button class="btn small">' + Hx('SayAddDaysOff', "Add days off") + '</button></form>'
      + '<p class="wlweek" role="group" aria-label="' + Hx('SayOffEveryWeekOn', "Off every week on") + '"><span>' + Hx('SayOffEveryWeekOn', "Off every week on") + '</span>' + names.map(k => '<button type="button" class="pfchip' + (week(k) ? ' on' : '') + '" data-wlweek="' + k + '" aria-pressed="' + !!week(k) + '"' + (week(k) && !week(k).mine ? ' disabled' : '') + '>' + esc(wlSays(wlOn('2027-01-03', k), { weekday: 'short' })) + '</button>').join('') + '</p></details>';
  }
  const wlList = () => { const r = wl.data, last = r.days[r.days.length - 1]; return '<div class="wltop"><button type="button" class="btn line small" data-wlgo="-7" aria-label="' + Hx('SayTheWeekBefore', "The week before") + '">' + icon('chevron-left') + '</button><b>' + esc((r.days[0] === r.today ? Tx('SayToday', "Today") : wlDate(r.days[0])) + ' – ' + wlDate(last)) + '</b><button type="button" class="btn line small" data-wlgo="7" aria-label="' + Hx('SayTheWeekAfter', "The week after") + '">' + icon('chevron-right') + '</button>' + (r.days[0] !== r.today ? '<button type="button" class="btn line small" data-wlgo="0">' + Hx('SayToday', "Today") + '</button>' : '') + '</div>'
    + '<div class="wlrow wlhead" aria-hidden="true"><span></span><div class="wldays">' + r.days.map(d => '<span' + (d === r.today ? ' class="today"' : '') + '>' + esc(wlSays(d, { weekday: 'short' })) + ' <b>' + Number(d.slice(8)) + '</b></span>').join('') + '</div></div><ul class="wllist">' + (r.free ? wlLine(r.free, '') : '') + r.people.map(u => wlLine(u, u.h)).join('') + '</ul>'; };
  /* What is said of days off shows at once, and Mench is told behind it (atOnce, page/atonce.js): `got` is what the server said, and `data` the same with what was changed here since. What was due then is given to somebody else
     within a minute, which the page follows as it is read again (page/current.js) */
  const wlDraw = () => { const at = $('wl'); if (at && wl.data) drawIn(at, wlList()); }, wlTake = (got, at) => { Object.assign(wl, { got, at }); return wl.data = laid('workload', structuredClone(got), at); }, wlShow = () => { if (wl.got) { wlTake(wl.got, wl.at); wlDraw(); } };
  const wlRead = async () => { const { r, at } = await readBehind('workload', wlAsk()).catch(() => ({})); return r && r.ok ? wlTake(r, at) : r; };
  views.workload = async () => {
    if (!ME) return signInFirst(); document.title = W('Workload') + ' | ' + SITE.name; const r = await wlRead(); if (!r || !r.ok) return appHead('Workload') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (wl.open && !r.people.some(u => u.h === wl.open)) wl.open = null; if (!r.runs && !wl.open && r.people.length) wl.open = r.people[0].h; return appHead('Workload', '', taskNew()) + '<div class="pf wl" id="wl">' + wlList() + '</div>';
  };
  views.workload.lays = true;
  // the week, whose line is open and which day of it are in the address. '-' is the line of what nobody has
  const wlIsDay = v => /^\d{4}-\d\d-\d\d$/.test(v); narrows('workload', { in: wl, redraw: wlDraw, keys: { from: { wide: null, is: wlIsDay }, who: { wide: null, get: () => (wl.open === null ? '' : wl.open || '-'), set: v => { wl.open = v === '' ? null : v === '-' ? '' : v; }, base: () => (wl.data && !wl.data.runs && wl.data.people.length ? wl.data.people[0].h : '') }, day: { wide: null, is: wlIsDay } } });
  const wlHolds = (x, d) => (x.week !== undefined ? new Date(d + 'T12:00:00Z').getUTCDay() === x.week : x.from <= d && d <= x.to), wlKey = x => [x.week ?? '', x.from || '', x.to || ''].join('/');
  const wlTell = (who, x, off, body) => { wl.off = true; atOnce({ on: 'workload/' + who, part: wlKey(x), x, show: wlShow, to: '/api/workload', body, lay(r, kind) {
    const u = kind === 'workload' && r.people.find(p => p.h === who); if (!u) return; u.off = u.off.filter(o => wlKey(o) !== wlKey(x)); if (off) u.off.push(x); u.days.forEach((d, i) => { d.off = u.off.some(o => wlHolds(o, r.days[i])) || undefined; }); } }); };
  const wlBack = (who, x) => wlTell(who, x, false, () => { const c = undone.filter(c => c.x && c.got && c.got.tag && c.on === 'workload/' + who && wlKey(c.x) === wlKey(x)).pop(), tag = x.tag || (c && c.got.tag); return tag ? { do: 'back', tag, confirmed: true } : null; });      // (one that was said a moment ago has its address from the answer to that)
  const wlSure = () => sure(Tx('SayTakeBackTheseDaysOff3llt', "Take back these days off?"), Tx('SayTakeThemBack', "Take them back"), Tx('SayWhatIsDueThenGoesBackToThem6vfn', "What is due then goes back to them."));
  document.addEventListener('submit', e => { if (!e.target.matches || !e.target.matches('[data-wladd]')) return; e.preventDefault(); const f = new FormData(e.target), who = e.target.closest('[data-wl]').dataset.wl, x = { from: f.get('from'), to: f.get('to') }; wlTell(who, { ...x, mine: true }, true, { do: 'off', who, ...x }); });
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('[data-wladd]'); if (f && e.target.name === 'from' && f.to.value < f.from.value) f.to.value = f.from.value; });
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('.wloff')) wl.off = e.target.open; }, true);
  document.addEventListener('click', async e => {
    const on = s => e.target.closest && e.target.closest(s), at = on('#wl'); if (!at) return; let b;
    if ((b = on('[data-wltask]'))) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); e.stopPropagation(); return taskOpen(b.dataset.wltask); }
    if ((b = on('[data-wlgo]'))) { const k = Number(b.dataset.wlgo), to = k ? wlOn(wl.data.days[0], k) : ''; wl.from = k < 0 && wl.data.days[0] > wl.data.today && to < wl.data.today ? '' : to; wl.day = ''; const r = await wlRead(); if (r && r.ok) wlDraw(); return; }
    const li = on('[data-wl]'), who = li && li.dataset.wl; if (!li) return;
    if ((b = on('[data-wlday]'))) { const same = wl.open === who && wl.day === b.dataset.wlday; wl.open = who; wl.day = same ? '' : b.dataset.wlday; return wlDraw(); }
    if (on('[data-wlopen]')) { const same = wl.open === who && !wl.day && wl.data.runs; wl.open = same ? null : who; wl.day = ''; return wlDraw(); }
    const u = wl.data.people.find(x => x.h === who), had = b => u && u.off.find(x => wlKey(x) === b); if (!u) return;
    if ((b = on('[data-wlback]'))) { const x = had(b.dataset.wlback); if (x && await wlSure()) wlBack(who, x); return; }
    if ((b = on('[data-wlweek]'))) { const week = Number(b.dataset.wlweek), x = had(wlKey({ week })); if (!x) return wlTell(who, { week, mine: true }, true, { do: 'off', who, week }); if (await wlSure()) wlBack(who, x); }
  }, true);
