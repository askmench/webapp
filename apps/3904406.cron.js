// @ts-check
// App 3904406 on mench.com: Loops (@Loops). When a loop runs: the five fields of a cron expression, read in UTC.
//   minute (0-59)  hour (0-23)  day of month (1-31)  month (1-12 or jan-dec)  day of week (0-7 or sun-sat; 0 and 7 are Sunday)
// A field is * (every), a number, a range (1-5), a list (1,15) or a step (*/5, 10-40/10). When both the day of the
// month and the day of the week are set, a day that fits either one fits, as cron has always had it.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const SPAN = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const numberOf = (i, v) => /^\d{1,2}$/.test(v) ? Number(v) : i === 3 && MONTHS.includes(v) ? MONTHS.indexOf(v) + 1 : i === 4 && DAYS.includes(v) ? DAYS.indexOf(v) : NaN;

// the expression as sets of the values each field takes, or null when it is not one
function parse(text) {
  const parts = String(text || '').trim().toLowerCase().split(/\s+/);
  if (parts.length !== 5) return null;
  const sets = [];
  for (let i = 0; i < 5; i++) {
    const [lo, hi] = SPAN[i], set = new Set();
    for (const piece of parts[i].split(',')) {
      const m = /^(\*|[a-z0-9]+)(?:-([a-z0-9]+))?(?:\/(\d{1,2}))?$/.exec(piece);
      if (!m || (m[1] === '*' && m[2])) return null;
      const step = m[3] ? Number(m[3]) : 1, top = i === 4 ? 6 : hi;
      const a = m[1] === '*' ? lo : numberOf(i, m[1]), b = m[1] === '*' ? top : m[2] ? numberOf(i, m[2]) : m[3] ? top : a;
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < lo || b > hi || a > b || step < 1) return null;
      for (let v = a; v <= b; v += step) set.add(i === 4 && v === 7 ? 0 : v);
    }
    sets.push(set);
  }
  return { text: parts.join(' '), sets, anyDay: parts[2] === '*', anyWeekday: parts[4] === '*' };
}
const dayFits = (c, d) => { const dom = c.sets[2].has(d.getUTCDate()), dow = c.sets[4].has(d.getUTCDay()); return c.anyDay && c.anyWeekday ? true : c.anyDay ? dow : c.anyWeekday ? dom : dom || dow; };
// does it run in the minute this moment is in
const matches = (c, d) => c.sets[0].has(d.getUTCMinutes()) && c.sets[1].has(d.getUTCHours()) && c.sets[3].has(d.getUTCMonth() + 1) && dayFits(c, d);
// the next minute it runs in after this moment, within five years; null when there is none (the 30th of February)
function next(c, from) {
  const t = new Date(Math.floor(from.getTime() / 60000) * 60000 + 60000), end = t.getTime() + 5 * 366 * 86400000;
  while (t.getTime() < end) {
    if (!c.sets[3].has(t.getUTCMonth() + 1)) { t.setUTCMonth(t.getUTCMonth() + 1, 1); t.setUTCHours(0, 0, 0, 0); continue; }
    if (!dayFits(c, t)) { t.setUTCDate(t.getUTCDate() + 1); t.setUTCHours(0, 0, 0, 0); continue; }
    if (!c.sets[1].has(t.getUTCHours())) { t.setUTCHours(t.getUTCHours() + 1, 0, 0, 0); continue; }
    if (!c.sets[0].has(t.getUTCMinutes())) { t.setTime(t.getTime() + 60000); continue; }
    return t;
  }
  return null;
}
// the common ones in words; any other is read as its five fields
function say(c) {
  const [mi, h, dom, mo, dow] = c.text.split(' '), two = v => String(v).padStart(2, '0'), at = /^\d+$/.test(mi) && /^\d+$/.test(h) ? two(h) + ':' + two(mi) + ' UTC' : '';
  if (mo !== '*') return '';
  if (dom === '*' && dow === '*') {
    if (mi === '*' && h === '*') return Sx('SayEveryMinute', "Every minute");
    if (/^\*\/\d+$/.test(mi) && h === '*') return Sx('SayEveryMinutes7jqt', "Every {} minutes", mi.slice(2));
    if (/^\d+$/.test(mi) && h === '*') return Sx('SayEveryHourAtPast9ikj', "Every hour, at {} past", two(mi));
    if (/^\d+$/.test(mi) && /^\*\/\d+$/.test(h)) return Sx('SayEveryHoursAtPast8m6n', "Every {} hours, at {} past", h.slice(2), two(mi));
    if (at) return Sx('SayEveryDayAt7amr', "Every day at {}", at);
  }
  if (at && dom === '*' && /^[a-z0-9,-]+$/.test(dow)) { const days = [...c.sets[4]].sort((a, b) => a - b).map(d => DAYS[d][0].toUpperCase() + DAYS[d].slice(1)); return Sx('SayEveryAt374s', "Every {} at {}", days.join(', '), at); }
  if (at && dow === '*' && /^[\d,-]+$/.test(dom)) { const days = [...c.sets[2]].sort((a, b) => a - b); return days.length === 1 ? Sx('SayOnDayOfEveryMonthAt1ce2', "On day {} of every month at {}", days[0], at) : Sx('SayOnDaysOfEveryMonthAt6yqr', "On days {} of every month at {}", days.join(', '), at); }
  return '';
}
// How often it runs, in parts, for a page to say shortly in its reader's own clock ("Daily 5:00 pm", "Hourly :34",
// "Mondays 12:01 am"): { kind: 'minute' | 'minutes' | 'hourly' | 'hours' | 'daily' | 'weekly' | 'monthly', every, minute,
// hour, days: [0..6, Sunday 0], or of the month [1..31] }. The hour and the days are UTC. null for any other schedule.
function often(c) {
  const [mi, h, dom, mo, dow] = c.text.split(' '), n = v => /^\d+$/.test(v), minute = n(mi) ? Number(mi) : null, hour = n(h) ? Number(h) : null;
  if (mo !== '*') return null;
  if (dom === '*' && dow === '*') {
    if (mi === '*' && h === '*') return { kind: 'minute' };
    if (/^\*\/\d+$/.test(mi) && h === '*') return { kind: 'minutes', every: Number(mi.slice(2)) };
    if (minute !== null && h === '*') return { kind: 'hourly', minute };
    if (minute !== null && /^\*\/\d+$/.test(h)) return { kind: 'hours', every: Number(h.slice(2)), minute };
    if (minute !== null && hour !== null) return { kind: 'daily', minute, hour };
    return null;
  }
  if (minute === null || hour === null) return null;
  if (dom === '*' && /^[a-z0-9,-]+$/.test(dow)) return { kind: 'weekly', minute, hour, days: [...c.sets[4]].sort((a, b) => a - b) };
  if (dow === '*' && /^[\d,-]+$/.test(dom)) return { kind: 'monthly', minute, hour, days: [...c.sets[2]].sort((a, b) => a - b) };
  return null;
}
// The same times in UTC, of an expression that says them by the clock on somebody's wall: `behind`, how many minutes that clock is behind UTC, as a browser says it (480 in Vancouver in winter). A day of the week moves with its hour.
// A day of the month stays, since no expression can say the last of one: it then runs in the first or the last minute that day has in UTC
function inUTC(c, behind) {
  const by = Math.trunc(Number(behind)) || 0, [mi, h, dom, mo, dow] = c.text.split(' '), round = (v, n) => ((v % n) + n) % n; if (!by || Math.abs(by) > 900 || !/^\d+$/.test(mi)) return c;
  if (h === '*') return parse([round(Number(mi) + by, 60), h, dom, mo, dow].join(' ')) || c;
  const at = [...c.sets[1]].map(x => x * 60 + Number(mi) + by), days = new Set(at.map(t => Math.floor(t / 1440))), [day] = days; if (days.size > 1 && (dow !== '*' || dom !== '*')) return c;
  if (dom !== '*' && day) return parse([day < 0 ? '0 0' : '59 23', dom, mo, dow].join(' ')) || c;
  return parse([round(at[0], 60), [...new Set(at.map(t => round(Math.floor(t / 60), 24)))].sort((a, b) => a - b).join(','), dom, mo, dow === '*' ? dow : [...c.sets[4]].map(d => round(d + day, 7)).sort((a, b) => a - b).join(',')].join(' ')) || c;
}
// The latest minute from `from` to `to` (both minutes since 1970, UTC, `to` included) that the schedule names, or 0. A run
// missed while no server was running loops is the latest one owed: a loop of every minute down for ten minutes runs once, not ten times.
function last(c, to, from) {
  for (let m = to; m >= from && to - m <= 7 * 24 * 60; m--) if (matches(c, new Date(m * 60000))) return m;
  return 0;
}

module.exports = { parse, matches, next, last, say, often, inUTC };
