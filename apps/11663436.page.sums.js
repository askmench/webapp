  // https://mench.com/@11663436 Day Plan
  /* The arithmetic of Day Plan (apps/11663436.js): how long the way is, when each begins and ends, what a day comes to and how it is shared out. Nothing of it reads the page, so a phone is told the same (apps/11663436.onphone.js), and its test runs it as it is.
     A stop is { id, from, to: when it may begin and has to be done, in minutes of the day, long: how many it takes, at: where it is, place: which home, soon: guests come there that day, done: it is begun or finished, can: who may have it, was: who has it
     now, set: the minute somebody was told, s: what the server says of it }. `by`: the numbers Mench gives: between, pace, saves, minutes: how long a cleaning takes that does not say, starts: the hour one may begin that does not say, step: to how many minutes the time is rounded that one begins at, late and soon: what a minute
     too late weighs, and where guests come that day */
  const dpMin = t => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null), dpClock = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  // how many minutes from one home to the next: none within one, and otherwise what it takes to leave and to get in, with the way between them at the pace of a city. Where the map lacks one of them it is taken for twice the first of these
  function dpWay(a, b, by) {
    if (!a || a.place === b.place) return 0; if (!a.at || !b.at) return by.between * 2; const r = Math.PI / 180;
    return Math.round(by.between + Math.hypot((b.at[1] - a.at[1]) * r * Math.cos((a.at[0] + b.at[0]) / 2 * r), (b.at[0] - a.at[0]) * r) * 6371 / by.pace * 60);
  }
  // one after another: when each begins and ends, how long the way was, how much too late it is done, and whether its hour is one they cannot be there at
  function dpTimes(list, by) {
    let was = null; return list.map(x => { const way = dpWay(was, x, by), free = Math.ceil(Math.max(was ? was.end + way : 0, x.from) / by.step) * by.step, begin = x.set ?? free, end = begin + x.long; return was = { ...x, way, begin, end, late: Math.max(0, end - x.to), early: begin < free }; });
  }
  // what a day comes to, to compare one with another: too late weighs the most, above all where guests come, and a day twice as long as another weighs four times as much, so that nobody has it all
  const dpCost = (list, by) => { const t = dpTimes(list.map(x => ({ ...x, set: undefined })), by), busy = t.reduce((sum, x) => sum + x.way + x.long, 0); return t.reduce((sum, x) => sum + x.late * (x.soon ? by.soon : by.late), 0) + busy * busy / 400; };
  const dpFirst = (a, b) => !!b.done - !!a.done || a.to - b.to || !!b.soon - !!a.soon || b.long - a.long || a.from - b.from;
  // one more, where it fits best, and of two places as good the later one: what has to be done first stays first. Nothing comes before what is begun or done already
  function dpInto(list, x, by) { const done = list.filter(y => y.done).length; let best = null; for (let i = x.done ? 0 : done; i <= (x.done ? done : list.length); i++) { const now = [...list.slice(0, i), x, ...list.slice(i)], cost = dpCost(now, by); if (!best || cost < best.cost + 1e-9) best = { now, cost }; } return best; }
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
  // one of what the server says, as the arithmetic has it, for whoever has it (`h`). What two do together takes each half as long
  const dpLow = h => String(h || '').replace(/^@/, '').toLowerCase(), dpOpen = s => s.state === 'Pending';
  const dpAs = (s, h, by) => ({ s, id: s.task, from: dpMin(s.start) ?? by.starts * 60, to: dpMin(s.due) ?? 1440, long: Math.round((s.minutes || by.minutes) / Math.max(1, s.people.length)), at: s.at, place: s.place || s.home, soon: !!s.next, done: !dpOpen(s),
    set: h === undefined ? undefined : dpMin(Object.entries(s.planned).find(([k]) => dpLow(k) === h)?.[1]) ?? undefined });
  // the day as it stands: Map(handle → their stops in order, with their times), and under '' what nobody has
  function dpStand(stops, by) {
    const days = new Map([['', stops.filter(s => !s.people.length).map(s => dpAs(s, undefined, by)).sort(dpFirst)]]); for (const h of new Set(stops.flatMap(s => s.people.map(u => dpLow(u.handle))))) { const list = stops.filter(s => s.people.some(u => dpLow(u.handle) === h)).map(s => dpAs(s, h, by));
      days.set(h, dpTimes(list.some(x => x.set !== undefined) ? list.sort((a, b) => (a.set ?? a.from) - (b.set ?? b.from)) : dpOrder(list, by), by)); }
    return days;
  }
  // the way a person goes, at a map: each home in its order
  const dpMap = list => { const at = list.filter((x, i) => x.at && (!i || list[i - 1].place !== x.place)).map(x => x.at.join(',')), last = at.pop(); return last ? 'https://www.google.com/maps/dir/?api=1&destination=' + last + (at.length ? '&waypoints=' + encodeURIComponent(at.slice(-9).join('|')) : '') : ''; };
