// App 12779729 on mench.com: Cash Flow (@CashFlow). Its arithmetic: the weeks, the days a bill falls on, and what each week leaves. Nothing of Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* Money is in cents and a day is a number (dayNo). What comes in or goes out is a move: { day, what: which of the numbers it is that the line of @LeftOfAWeek on Mench knows, cents, cur }, its amount above 0 but for what somebody planned
   themselves, which goes out where it is below. Whether a number is added or taken away is said by that line, and not here. */
const { dayNo, dayOf } = require('./7930787.pace');
const N = Number;
const parts = day => dayOf(day).split('-').map(N), at = (y, m, d) => dayNo(new Date(Date.UTC(y, m - 1, Math.min(d, new Date(Date.UTC(y, m, 0)).getUTCDate()))).toISOString().slice(0, 10));      // at: that day of a month, its last one where it has none such

/** So many weeks from a day on: the first is what is left of the one it is in, the others begin on the weekday `first`: 0 for a Sunday, and 1, a Monday, where nobody says one (days are counted from a Thursday, so the weekday of one is 4 more) @param {number} today @param {number} n @param {number} [first] @returns {{ from: number, to: number }[]} */
function weeksFrom(today, n, first = 1) { const end = today + 6 - (((today + 4 - first) % 7) + 7) % 7; return Array.from({ length: n }, (_, i) => (i ? { from: end + 7 * i - 6, to: end + 7 * i } : { from: today, to: end })); }
/** The days from one to another on which that day of a month falls: [{ day, month: '2027-01' }] @param {number} nth @param {number} from @param {number} to */
function monthly(nth, from, to) { const out = []; for (let [y, m] = parts(from); ; m === 12 ? (y++, m = 1) : m++) { const day = at(y, m, nth); if (day > to) return out; if (day >= from) out.push({ day, month: y + '-' + String(m).padStart(2, '0') }); } }
/** That day of the month after the one a day is in @param {number} day @param {number} nth */
const monthAfter = (day, nth) => (([y, m]) => (m === 12 ? at(y + 1, 1, nth) : at(y, m + 1, nth)))(parts(day));
/** The days from one to another on which something planned falls. `on`: its first day; `every`: 'once', 'weekly', 'biweekly', 'monthly', or 'semimonthly', which is that day of a month and the one half a month from it
    @param {{ on: number, every: string }} x @param {number} from @param {number} to @returns {number[]} */
function falls({ on, every }, from, to) {
  const step = { weekly: 7, biweekly: 14 }[every], out = []; if (every === 'once' || !every) return on >= from && on <= to ? [on] : [];
  if (step) { for (let d = on + Math.max(0, Math.ceil((from - on) / step)) * step; d <= to; d += step) out.push(d); return out; }
  const [, , d] = parts(on), days = every === 'semimonthly' ? [d, d > 15 ? d - 15 : d + 15] : [d]; return days.flatMap(k => monthly(k, Math.max(from, on), to).map(x => x.day)).sort((a, b) => a - b);
}
/** What each of these weeks leaves: [{ from, to, parts: what the line adds and takes away, each in cents, in: what of it comes in, out: what goes out, left, after: what there is once the week is over }].
      terms      the numbers the line knows
      rate(cur)  what one of a currency is worth in the one all of it is told in, 0 where nobody knows: that is in no sum
      works(v)   the line worked out: { left, parts } of these numbers, by their names
      bank       what there is before the first of them
    @param {{ day: number, what: string, cents: number, cur: string }[]} moves @param {{ from: number, to: number }[]} weeks @param {{ terms: string[], rate: (cur: string) => number, works: (v: Record<string, number>) => { left: number, parts: number[] }, bank?: number }} how */
function flow(moves, weeks, { terms, rate, works, bank = 0 }) {
  let after = bank; return weeks.map(({ from, to }) => {
    const v = Object.fromEntries(terms.map(t => [t, 0])); for (const m of moves) if (m.day >= from && m.day <= to && m.what in v) v[m.what] += m.cents * rate(m.cur);
    const { left, parts } = works(v), some = parts.map(Math.round); after += Math.round(left); return { from, to, parts: some, in: some.reduce((a, x) => a + Math.max(0, x), 0), out: some.reduce((a, x) => a - Math.min(0, x), 0), left: Math.round(left), after };
  });
}
/** Which of them leaves the least, by what there is then: its place, the first of several alike @param {{ after: number }[]} weeks */
const lowest = weeks => weeks.reduce((a, w, i) => (w.after < weeks[a].after ? i : a), 0);
module.exports = { weeksFrom, monthly, monthAfter, falls, flow, lowest };
