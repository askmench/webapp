// App 7930776 on mench.com: Financials (@Financials), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* What is still to be paid out of the reservations: what is overdue, due now and not due yet, each payout by itself; and what the reservations ahead bring in. Payout Monitor says all of it (apps/7930782.js). */
const Sx = require('../say');

module.exports = async c => {
  const { a } = c, title = (await c.called('Financials')).name; if (a.ahead) return ahead(c, title);
  const stands = (await c.menu('PayoutStands')).filter(s => ['late', 'now', 'later', 'paid'].includes(s.key)), on = stands.some(s => s.key === a.to) ? a.to : 'late', r = await c.read('reconciliation', { view: 'payouts', owed: on, q: a.q, skip: a.skip, ...(a.skip ? {} : { board: 1 }) }), no = c.not(r, title); if (no) return no;
  if (!r.ready || r.none || r.may === false) return { title, rows: [{ words: Sx('SayNoMoneyIsLate', "No money is late"), quiet: true }] };
  const b = r.board, sums = list => (list && list.length ? list.map(x => c.money(x.cents / 100, x.cur)).join(' + ') : c.money(0, (b && b.cur) || 'USD')), when = (b && b.when) || {}, tone = { late: 'red', now: 'orange', later: undefined };
  return { title, find: c.here({ to: a.to, q: '' }), typed: a.q || undefined, tabs: stands.map(s => ({ name: s.name, at: c.here({ to: s.key === 'late' ? '' : s.key }), on: s.key === on || undefined, n: when[s.key] && s.key !== 'later' ? when[s.key].n || undefined : undefined })),
    rows: [...(b ? [{ numbers: ['late', 'now', 'later'].filter(k => when[k]).map(k => ({ name: (stands.find(s => s.key === k) || {}).name || k, value: sums(when[k].own), about: when[k].n === 1 ? Sx('Say1Reservation63da', "1 {reservation}") : Sx('SayReservations8a6i', "{} {reservations}", c.n(when[k].n)), tone: tone[k], at: c.here({ to: k === 'late' ? '' : k }) })) }, { title: (await c.called('PayoutCardsReservationsAhead')).name || title, at: c.here({ ahead: 1 }) }] : []),
      ...(r.rows.length ? r.rows.map(x => ({ title: x.guest || x.code || x.t, about: [x.t, x.ch].filter(Boolean).join(' · '), more: [x.late > 0 && on === 'late' ? (x.late === 1 ? Sx('Say1DayLate0fkn', "1 day late") : Sx('SayDaysLate0u7m', "{} days late", c.n(x.late))) : x.by ? c.day(x.by) : '', x.code].filter(Boolean).join(' · '), value: c.money((x.left === undefined || x.left === null ? x.cents : x.left) / 100, x.cur), tone: tone[on], at: c.to(3900264, { booking: x.h }) })) : [{ words: on === 'late' ? Sx('SayNoMoneyIsLate', "No money is late") : Sx('SayNothingIsStillToComeOfTheReservationsOfThese9n7f', "Nothing is still to come of the {reservations} of these days."), quiet: true }])],
    next: r.more ? c.here({ to: a.to, q: a.q, skip: (Number(a.skip) || 0) + r.rows.length }) : undefined };
};
async function ahead(c, title) {
  const r = await c.read('financials'), no = c.not(r, title); if (no) return no; if (!r.ready || !r.n) return { title, rows: [{ words: Sx('SayNoReservationsYet', "No {reservations} yet"), quiet: true }] };
  return { title: (await c.called('PayoutCardsReservationsAhead')).name || title, about: r.n === 1 ? Sx('Say1UpcomingOrCurrentReservation6td5', "1 upcoming or current {reservation}") : Sx('SayUpcomingAndCurrentReservations4ctc', "{} upcoming and current {reservations}", c.n(r.n)),
    rows: [{ numbers: r.currencies.map(x => ({ name: x.name || x.code, value: c.money(x.own.total, x.code), about: x.n === 1 ? Sx('Say1Reservation63da', "1 {reservation}") : Sx('SayReservations8a6i', "{} {reservations}", c.n(x.n)) })) }, ...(r.channels.length ? [{ bars: r.channels.map(x => ({ name: x.name, value: x.own.map(o => c.money(o.total, o.code)).join(' + '), part: r.sum.total ? Math.max(0, x.sum.total / r.sum.total) : 0, about: x.n === 1 ? Sx('Say1Reservation63da', "1 {reservation}") : Sx('SayReservations8a6i', "{} {reservations}", c.n(x.n)) })) }] : []),
      ...r.rows.map(x => ({ title: x.guest || x.code, about: x.listing && x.listing.t, more: [c.days(x.in, x.out), x.ch].filter(Boolean).join(' · '), value: c.money(x.total, x.cur), at: c.to(3900264, { booking: x.h }) }))] };
}
