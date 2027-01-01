  // https://mench.com/@11663436 Day Plan
  /* Day Plan (apps/11663436.js): who goes where on a day, and in which order. A part for each person, with a line for each home they have: when they begin and end there, how far it was from the one before, and whether they are done in time. What nobody has
     yet stands first. A press plans the day: it shares out what nobody has among whoever works that day, by who is near and who has least to do, and puts each in order. That is worked out here, costs nothing and changes nothing: each line can be given to
     somebody else by hand, and only Use this plan writes it */
  const dp = { day: '', space: '', data: null, make: null };      // day: '' is today. make: while a plan is made, { who: whoever works that day, all: whether what somebody has already may move too, hand: what was chosen by hand, of each task }

  /* ---- the arithmetic: nothing of it reads the page. A stop is { id, from, to: when it may begin and has to be done, in minutes of the day, long: how many it takes, at: where it is, place: which home, soon: guests come there that day, done: it is begun or finished, can: who may have it, was: who has it now, set: the minute somebody was told } ---- */
  const dpMin = t => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null), dpClock = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  // how many minutes from one home to the next: none within one, and otherwise what it takes to leave and to get in, with the way between them at the pace of a city. Where the map lacks one of them it is taken for twice the first of these
  function dpWay(a, b, by) {
    if (!a || a.place === b.place) return 0; if (!a.at || !b.at) return by.between * 2; const r = Math.PI / 180;
    return Math.round(by.between + Math.hypot((b.at[1] - a.at[1]) * r * Math.cos((a.at[0] + b.at[0]) / 2 * r), (b.at[0] - a.at[0]) * r) * 6371 / by.pace * 60);
  }
  // one after another: when each begins and ends, how long the way was, how much too late it is done, and whether its hour is one they cannot be there at
  function dpTimes(list, by) {
    let was = null; return list.map(x => { const way = dpWay(was, x, by), free = Math.ceil(Math.max(was ? was.end + way : 0, x.from) / 5) * 5, begin = x.set ?? free, end = begin + x.long; return was = { ...x, way, begin, end, late: Math.max(0, end - x.to), early: begin < free }; });
  }
  // what a day comes to, to compare one with another: too late weighs the most, above all where guests come, and a day twice as long as another weighs four times as much, so that nobody has it all
  const dpCost = (list, by) => { const t = dpTimes(list.map(x => ({ ...x, set: undefined })), by), busy = t.reduce((sum, x) => sum + x.way + x.long, 0); return t.reduce((sum, x) => sum + x.late * (x.soon ? 30 : 10), 0) + busy * busy / 400; };
  const dpFirst = (a, b) => !!b.done - !!a.done || a.to - b.to || !!b.soon - !!a.soon || b.long - a.long || a.from - b.from;
  // one more, where it fits best, and of two places as good the later one: what has to be done first stays first. Nothing comes before what is begun or done already
  function dpInto(list, x, by) { let best = null; for (let i = x.done ? 0 : list.filter(y => y.done).length; i <= (x.done ? list.filter(y => y.done).length : list.length); i++) { const now = [...list.slice(0, i), x, ...list.slice(i)], cost = dpCost(now, by); if (!best || cost < best.cost + 1e-9) best = { now, cost }; } return best; }
  const dpOrder = (list, by) => [...list].sort(dpFirst).reduce((now, x) => dpInto(now, x, by).now, []);
  /* `has`: what each person keeps, Map(handle → stops); `free`: what is to be shared out; `who`: among whom. Each goes where it adds the least, and then each is tried once more with all the others in place. What somebody has already goes to another only
     where that saves enough (`by.saves`, of which a minute of a day of some three hours is one). Gives the same Map with all of them, each in order, and under '' what nobody may have */
  function dpShare(has, free, who, by) {
    const days = new Map([...who.map(h => [h, []]), ...[...has].map(([h, list]) => [h, dpOrder(list, by)]), ['', []]]), take = (h, x) => days.set(h, days.get(h).filter(y => y !== x));
    const best = x => who.filter(h => !x.can || x.can.has(h)).reduce((top, h) => { const got = dpInto(days.get(h), x, by), more = got.cost - dpCost(days.get(h), by) + (x.was && x.was !== h ? by.saves || 0 : 0); return !top || more < top.more ? { h, more, now: got.now } : top; }, null);
    for (const x of [...free].sort(dpFirst)) { const to = best(x); if (to) days.set(to.h, to.now); else days.get('').push(x); }
    for (let round = 0, moved = true; moved && round < 4; round++) { moved = false; for (const x of free) { const [h] = [...days].find(([, list]) => list.includes(x)), was = days.get(h); if (!h) continue; take(h, x); const cost = dpCost(was, by) - dpCost(days.get(h), by) + (x.was && x.was !== h ? by.saves || 0 : 0), to = best(x); if (to.more < cost - .5) { days.set(to.h, to.now); moved = true; } else days.set(h, was); } }
    return days;
  }
  /* ---- end of the arithmetic ---- */

  const dpBy = () => ({ between: decides('MinutesBetweenTwoHomes'), pace: decides('KilometersAnHourBetweenHomes'), saves: decides('MinutesSavedBeforeAHomeMoves') }), dpDay = () => dp.day || pfToday(), dpNext = (day, k) => { const t = new Date(day + 'T12:00:00'); t.setDate(t.getDate() + k); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const dpHour = m => new Date('2000-01-01T' + dpClock(m)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }), dpLong = m => (m === 60 ? Tx('Say1Hour4287', "1 hour") : Tx('SayHours4y4x', "{} hours", n(Math.round(m / 15) / 4)));
  const dpStops = () => dp.data.stops.filter(s => !dp.space || low(s.space) === low(dp.space)), dpSpaces = () => dp.data.spaces.filter(w => !dp.space || low(w.handle) === low(dp.space)), dpOpen = s => s.state === 'Pending';
  // everybody who could have one of these: the people of their projects, and whoever has one
  const dpFolk = () => new Map([...dpSpaces().flatMap(w => w.members), ...dpStops().flatMap(s => s.people)].map(u => [low(u.handle), u]));
  // one of them as the arithmetic has it. What two do together takes each half as long
  const dpStop = (s, h) => ({ s, id: s.task, from: dpMin(s.start) ?? decides('HourACleaningStarts') * 60, to: dpMin(s.due) ?? 1440, long: Math.round((s.minutes || decides('MinutesOfACleaning')) / Math.max(1, s.people.length)), at: s.at, place: s.place || s.home, soon: !!s.next, done: !dpOpen(s), can: (w => w && new Set(w.members.map(u => low(u.handle))))(dp.data.spaces.find(w => low(w.handle) === low(s.space))) || null,
    set: h === undefined ? undefined : dpMin(Object.entries(s.planned).filter(([k]) => low(k) === h).map(e => e[1])[0]) ?? undefined });
  // the day as it stands: Map(handle → their stops in order, with their times), and under '' what nobody has
  function dpStands() {
    const by = dpBy(), days = new Map([['', dpStops().filter(s => !s.people.length).map(s => dpStop(s)).sort(dpFirst)]]); for (const h of dpFolk().keys()) { const list = dpStops().filter(s => s.people.some(u => low(u.handle) === h)).map(s => dpStop(s, h)); if (list.length) days.set(h, dpTimes(list.some(x => x.set !== undefined) ? list.sort((a, b) => (a.set ?? a.from) - (b.set ?? b.from)) : dpOrder(list, by), by)); }
    return days;
  }
  // ...and as it would be. What is begun or done, what two have, and what its reader may not give stays with whoever has it. Whoever does not work that day has nothing else: it goes to those who do
  function dpWould() {
    const by = dpBy(), m = dp.make, has = new Map(), free = [], none = [], keep = (h, x) => has.set(h, [...(has.get(h) || []), x]);
    for (const s of dpStops()) { const x = dpStop(s), its = s.people.map(u => low(u.handle)), hand = m.hand.get(s.task); if (hand !== undefined) { if (hand) keep(hand, x); else none.push(x); } else if (its.length && (!dpOpen(s) || !s.give || its.length > 1 || (!m.all && m.who.has(its[0])))) for (const h of its) keep(h, x); else if (s.give && dpOpen(s)) free.push(!m.who.has(its[0]) ? x : { ...x, was: its[0], can: x.can && new Set([...x.can, ...its]) }); else none.push(x); }
    const days = dpShare(has, free, [...m.who], by); days.get('').push(...none); for (const [h, list] of days) if (h) days.set(h, dpTimes(list, by)); return days;
  }
  // what the plan changes: who has it from now on, and when they begin
  const dpChanges = days => [...days].flatMap(([h, list]) => list.filter(x => dpOpen(x.s) && (x.s.give || (h && x.s.mine))).map(x => ({ task: x.id, who: h, at: h ? dpClock(x.begin) : '', s: x.s }))).filter(c => { const had = c.s.people.some(u => low(u.handle) === c.who), at = Object.entries(c.s.planned).find(([k]) => low(k) === c.who); return c.who ? !had || !at || at[1] !== c.at : c.s.people.length > 0; });

  const dpGuests = s => (s.next === 1 ? Tx('Say1GuestComesThatDay0dpg', "1 {guest} comes that day") : s.next > 1 ? Tx('SayGuestsComeThatDay759b', "{} {guests} come that day", n(s.next)) : s.next ? Tx('SaySomebodyComesThatDay9rdx', "somebody comes that day") : '');
  // the way a person goes, at a map: each home in its order
  const dpMap = list => { const at = list.filter((x, i) => x.at && (!i || list[i - 1].place !== x.place)).map(x => x.at.join(',')), last = at.pop(); return last ? 'https://www.google.com/maps/dir/?api=1&destination=' + last + (at.length ? '&waypoints=' + encodeURIComponent(at.slice(-9).join('|')) : '') : ''; };
  function dpRow(x, h, folk) {
    const s = x.s, makers = new Set(dpStops().map(y => y.by)), chosen = dp.make && s.give && dpOpen(s) && s.people.length < 2, can = chosen ? [...folk].filter(([k]) => !x.can || x.can.has(k) || k === h) : [];
    const facts = [s.city, dpLong(x.long), dpGuests(s), makers.size > 1 ? Tx('SayFor6xk3', "for {}", s.by) : ''].filter(Boolean).join(' · '), when = h ? dpHour(x.begin) + ' – ' + dpHour(x.end) : s.start || s.due ? [s.start && dpHour(x.from), s.due && dpHour(x.to)].filter(Boolean).join(' – ') : '';
    return (h && x.way ? '<li class="dpway">' + Hx('SayMinutesToTheNext7bym', "{} minutes to the next", n(x.way)) + '</li>' : '') + '<li class="dprow' + (dpOpen(s) ? '' : ' s-' + esc(s.state)) + '"><span class="dpwhen' + (h && !dp.make && x.set === undefined ? ' dpguess" title="' + Hx('SayWorkedOutNobodyPlannedThisHourYet2beq', "Worked out: nobody planned this hour yet") : '') + '">' + esc(when) + '</span><div><button type="button" class="dphome" data-dptask="' + esc(s.task) + '"><b>' + esc(s.home) + '</b></button><small>' + esc(facts) + '</small>'
      + (h && x.late && dpOpen(s) ? '<small' + (x.soon ? ' class="dplate">' + icon('triangle-exclamation') + ' ' : '>') + Hx('SayAfterItHasToBeDone86r3', "{} after it has to be done", esc(x.late < 90 ? Tx('SayMinutes2lp1', "{} minutes", n(x.late)) : dpLong(x.late))) + (x.soon ? '' : ' · ' + Hx('SayNobodyComesThatDay8f7h', "nobody comes that day")) + '</small>' : h && x.early && dpOpen(s) ? '<small class="dplate">' + icon('triangle-exclamation') + ' ' + Hx('SayTheyCannotBeThereByThen', "They cannot be there by then") + '</small>' : '') + '</div>'
      + (chosen ? '<select class="field" data-dpgive="' + esc(s.task) + '" aria-label="' + esc(Tx('SayWhoHas7hxp', "Who has {}", s.home)) + '"><option value="">' + Hx('SayNobodyYet', "Nobody yet") + '</option>' + can.map(([k, u]) => '<option value="' + esc(k) + '"' + (k === h ? ' selected' : '') + '>' + esc(u.name) + '</option>').join('') + '</select>' : dpOpen(s) ? '' : '<span class="dpstate">' + esc(menuSay('TaskStatus', s.state)) + '</span>') + '</li>';
  }
  const dpAway = h => ((dp.data && dp.data.away) || []).some(x => low(x) === h), dpOff = () => Hx('SayOffThatDay7s93', "off that day");      // (Workload says who is)
  function dpPart(h, list, folk) {
    const u = folk.get(h), busy = list.reduce((sum, x) => sum + x.long, 0), map = h && dpMap(list), homes = list.length === 1 ? Tx('Say1Home9e75', "1 home") : Tx('SayHomes9t0m', "{} homes", n(list.length));
    return '<section class="dpone' + (h ? '' : ' dpfree') + '"><header>' + (h ? avatar(u) : '') + '<div><h3>' + (h ? esc(u.name) : Hx('SayNobodyYet', "Nobody yet")) + '</h3><small>' + esc([homes, dpLong(busy), h ? Tx('SayTo22du', "{} to {}", dpHour(list[0].begin), dpHour(list[list.length - 1].end)) : ''].filter(Boolean).join(' · ')) + '</small>' + (dpAway(h) ? '<small class="dplate">' + icon('triangle-exclamation') + ' ' + dpOff() + '</small>' : '') + '</div>'
      + (map ? '<a class="btn small line" href="' + esc(map) + '" target="_blank" rel="noopener noreferrer">' + pic('DayPlan', 'arrow-right') + ' ' + Hx('SayDirections', "Directions") + '</a>' : '') + '</header><ul>' + list.map(x => dpRow(x, h, folk)).join('') + '</ul></section>';
  }
  const dpSums = days => { const all = dpStops(), late = [...days].flatMap(([h, list]) => (h ? list.filter(x => dpOpen(x.s) && x.late && x.soon) : [])).length, free = (days.get('') || []).length, h = all.reduce((sum, s) => sum + (s.minutes || decides('MinutesOfACleaning')), 0); return [all.length === 1 ? Tx('Say1Home9e75', "1 home") : Tx('SayHomes9t0m', "{} homes", n(all.length)), dpLong(h), !free ? '' : free === 1 ? Tx('Say1HasNobodyYet164o', "1 has nobody yet") : Tx('SayHaveNobodyYet0tsz', "{} have nobody yet", n(free)), !late ? '' : late === 1 ? Tx('Say1IsDoneTooLate66gw', "1 is done too late") : Tx('SayAreDoneTooLate58m4', "{} are done too late", n(late))].filter(Boolean).join(' · '); };
  function dpMake(folk) {
    const m = dp.make; return '<section class="dpmake"><h3>' + Hx('SayWhoWorksThatDay9qr0', "Who works that day?") + '</h3><div class="dpwho" role="group">' + [...folk].map(([h, u]) => '<label><input type="checkbox" data-dpwho="' + esc(h) + '"' + (m.who.has(h) ? ' checked' : '') + '>' + avatar(u, 's') + '<span>' + esc(u.name) + (dpAway(h) ? ' <small>' + dpOff() + '</small>' : '') + '</span></label>').join('') + '</div>'
      + '<label class="saptick"><input type="checkbox" data-dpall' + (m.all ? ' checked' : '') + '> <span>' + Hx('SayMoveWhatSomebodyHasAlreadyAsWell', "Move what somebody has already as well") + '</span></label></section>';
  }
  function dpBar(days) {
    const all = dpChanges(days), given = all.filter(c => !c.s.people.some(u => low(u.handle) === c.who)).length;
    return '<div class="dpbar"><p>' + (!all.length ? Hx('SayThisIsHowItStandsAlready9icn', "This is how it stands already.") : (given ? (given === 1 ? Hx('Say1IsGivenToSomebodyWhoIsTold76ha', "1 is given to somebody, who is told.") : Hx('SayAreGivenToSomebodyAndEachOfThemIsTold5ey9', "{} are given to somebody, and each of them is told.", n(given))) + ' ' : '') + Hx('SayEachGetsAnHourToBegin8l6u', "Each gets an hour to begin.")) + '</p><button type="button" class="btn line" data-dpleave>' + Hx('SayLeaveItAsItIs', "Leave it as it is") + '</button><button type="button" class="btn" data-dpuse' + (all.length ? '' : ' disabled') + '>' + Hx('SayUseThisPlan', "Use this plan") + '</button></div>';
  }
  function dpBody() {
    const all = dpStops(); if (!all.length) return nothingFits() || empty(Tx('SayNothingIsToBeDoneAtAHomeThatDay', "Nothing is to be done at a home that day"), Hx('SayACleaningStandsHereOnTheDayItIsDueAsInTasksW1nzf', "A cleaning stands here on the day it is due, as in {Tasks}: whoever has it, in whichever {space}."));
    const folk = dpFolk(), days = dp.make ? dpWould() : dpStands(), free = days.get('') || [], order = [...days].filter(([h, list]) => h && list.length).sort((a, b) => a[1][0].begin - b[1][0].begin || String(folk.get(a[0]).name).localeCompare(folk.get(b[0]).name));
    return (dp.make ? dpMake(folk) : '') + '<p class="dpsums">' + esc(dpSums(days)) + '</p>' + (free.length ? dpPart('', free, folk) : '') + order.map(([h, list]) => dpPart(h, list, folk)).join('') + (dp.make ? dpBar(days) : '');
  }
  function dpHead() {
    const day = dpDay(), today = pfToday(), t = new Date(day + 'T12:00:00'), may = dp.data && dpStops().some(s => s.give && dpOpen(s)), w = dp.data ? dp.data.spaces : [], to = (d, says, cls) => '<button type="button" class="btn small line' + (cls || '') + '" data-dpday="' + d + '"' + (d === day ? ' aria-pressed="true"' : '') + '>' + says + '</button>';
    return '<div class="dphead"><span class="dpday">' + '<button type="button" class="btn small line" data-dpday="' + dpNext(day, -1) + '" aria-label="' + Hx('SayTheDayBefore', "The day before") + '">' + icon('arrow-left') + '</button><b>' + esc(t.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })) + '</b><button type="button" class="btn small line" data-dpday="' + dpNext(day, 1) + '" aria-label="' + Hx('SayTheDayAfter', "The day after") + '">' + icon('arrow-right') + '</button></span>'
      + to(today, Hx('SayToday', "Today")) + to(dpNext(today, 1), Hx('SayTomorrow', "Tomorrow")) + (w.length > 1 || dp.space ? '<select class="field" data-dpspace aria-label="' + esc(W('workspace')) + '"><option value="">' + Hx('SayEverySpace', "Every {space}") + '</option>' + w.map(x => '<option value="' + esc(x.handle) + '"' + (low(x.handle) === low(dp.space) ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' : '')
      + (may && !dp.make ? '<button type="button" class="btn small dpgo" data-dpmake>' + icon('wand-magic-sparkles') + ' ' + Hx('SayPlanThisDay', "Plan this day") + '</button>' : '') + '</div>';
  }
  function dpDraw() { const box = $('dpout'); if (box && dp.data) box.innerHTML = dpHead() + dpBody(); }
  narrows('dayplan', { in: dp, redraw: dpDraw, keys: { day: { is: v => /^\d{4}-\d{2}-\d{2}$/.test(v), wide: null }, space: { says: v => W('workspace') + ': ' + ((dp.data && dp.data.spaces.find(w => low(w.handle) === low(v))) || { name: '@' + v }).name } } });
  views.dayplan = async () => {
    document.title = W('DayPlan') + ' | ' + SITE.name; if (!ME) return signInFirst(); const day = dpDay(), at = Date.now(), r = await get('/api/dayplan?day=' + day); if (!r || r.preparing || !r.ok) return appHead('DayPlan') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!dp.data || dp.data.day !== r.day) dp.make = null; dp.data = laid('dayplan', r, at); if (r.loading) setTimeout(() => { if (route()[0] === 'dayplan' && !dp.make && !document.querySelector('dialog[open]')) render(); }, 4000);
    return appHead('DayPlan') + '<div class="pf dp" id="dpout">' + dpHead() + dpBody() + '</div>';
  };
  // the plan is used: it stands at once, and is written behind that. What was not theirs to change, or was changed by somebody meanwhile, is said
  function dpUse() {
    const folk = dpFolk(), all = dpChanges(dpWould()), day = dp.data.day; dp.make = null;
    atOnce({ on: 'dayplan/' + day, to: '/api/dayplan', body: { day, stops: all.map(({ task, who, at }) => ({ task, who, at })) }, show: is => { if (!is && dp.data && dp.data.day === day) render(); else dpDraw(); },
      lay: (r, kind) => { if (kind === 'dayplan' && r.day === day) for (const c of all) { const s = r.stops.find(x => x.task === c.task), u = folk.get(c.who); if (!s) continue; if (!u) Object.assign(s, { people: [], planned: {} }); else { if (!s.people.some(x => low(x.handle) === c.who)) s.people = [u]; s.planned = { ...s.planned, [u.handle]: c.at }; } } },
      yes: r => { if (dp.data && dp.data.day === day && !dp.make) { dp.data = r; dpDraw(); } if (r.left.length) toast(Tx('SayStayedAsItWas5hrw', "{} stayed as it was: {}", r.left[0].title, r.left[0].why)); } });
    dp.data = laid('dayplan', structuredClone(dp.data), 0, undone[undone.length - 1]); dpDraw();
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const task = e.target.closest('[data-dptask]'), day = e.target.closest('[data-dpday]'); if (task) return late('taskOver', task.dataset.dptask);
    if (day) { dp.day = day.dataset.dpday === pfToday() ? '' : day.dataset.dpday; dp.make = null; return render(); } if (!$('dpout')) return;
    if (e.target.closest('[data-dpmake]')) { const has = new Set(dpStops().flatMap(s => s.people.map(u => low(u.handle)))); dp.make = { who: new Set([...(has.size ? has : dpFolk().keys())].filter(h => !dpAway(h))), all: false, hand: new Map() }; return dpDraw(); }
    if (e.target.closest('[data-dpleave]')) { dp.make = null; return dpDraw(); } if (e.target.closest('[data-dpuse]')) dpUse();
  });
  document.addEventListener('change', e => {
    const d = e.target.dataset || {}; if (d.dpspace !== undefined) { dp.space = e.target.value; dp.make = null; return dpDraw(); } if (!dp.make) return;
    if (d.dpwho !== undefined) { if (e.target.checked) dp.make.who.add(d.dpwho); else dp.make.who.delete(d.dpwho); dpDraw(); } else if (d.dpall !== undefined) { dp.make.all = e.target.checked; dpDraw(); } else if (d.dpgive !== undefined) { dp.make.hand.set(d.dpgive, e.target.value); dpDraw(); }
  });
