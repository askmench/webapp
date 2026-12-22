// @ts-check
// App 5733853 on mench.com: Genie Billing (@GenieBilling), as it was named on 15 December 2026. Until then this file was billing.js.
// Genie Billing: what a company owes for the listings Genie works on (Shervin, 11 December 2026, 7:02 pm).
//
// "They pay us a certain percentage of their total properties' monthly gross income to incentivize Genie to maximize
// that income for each property ... charged based on the number of active properties they have ... we calculate what
// percentage of that month we were active, and then we get that percentage of their total income ... 1.5% with a PMS
// connection ... 4.5% if they connect through ... Airbnb or Booking accounts directly, and they don't have a PMS ...
// a forecast of the last month, the current month, and the next month."
//
// This file is the arithmetic, with nothing of the ledger or of Stripe in it (apps/5733853.js has those):
//   a property      a listing Genie was on for, that is not a unit of one Genie was on for too: a multi-unit's units
//                   earn for it
//   its income      the stays booked at it (and at its units), before taxes, each night counted in the month it falls
//                   in: a stay of 28 November to 3 December earns three nights in November and two in December
//   its share       of the month, the part Genie was on for it: on from the 11th of a 30-day month is 20 of 30 days.
//                   For this month and the next, Genie is taken to stay on to the month's end
//   its rate        the Genie Commission Rate, the same for every property, with a PMS or without (14 December 2026,
//                   5:04 pm: "use that universal commission rate ... apply that commission on the top-line revenue"):
//                   the value of @GenieCommissionRate's link under @TalkToGenieAI, 2.5%. Until then 1.5% with a PMS and
//                   4.5% without (@GenieBaseRate, @GenieNoPMSRate, no longer read)
//   its income      is its top-line revenue: what guests paid for their stays before taxes (the nightly rate, cleaning
//                   and fees), before channel fees and expenses
//   its fee         rate × share × income, in the currency its stays were paid in
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger

const N = v => Number(v) || 0;
const r2 = x => Math.round(x * 100) / 100;
const TZ = 'America/Vancouver';                               // where the business is: a month begins at midnight there

/* ---------- months ---------- */
const monthOf = (t = Date.now(), tz = TZ) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit' }).format(new Date(t)).slice(0, 7);
const addMonth = (ym, k) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + k, 1)); return d.toISOString().slice(0, 7); };
const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
// the instant a day begins in a time zone: the UTC midnight of that date, moved by the zone's offset on that day
function startOfDay(date, tz = TZ) {
  const utc = Date.parse(date + 'T00:00:00Z'), parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(utc));
  const get = k => N(parts.find(p => p.type === k).value), shown = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return utc - (shown - utc);
}
const bounds = (ym, tz = TZ) => [startOfDay(ym + '-01', tz), startOfDay(addMonth(ym, 1) + '-01', tz)];
const nameOf = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 15)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };

/* ---------- Genie's share of a month ----------
   intervals: [[from, to or null]] in milliseconds, when Genie was on. `open`: whether one still on is taken to stay on
   to the month's end (this month and the next); otherwise it counts up to `now`. */
function share(intervals, ym, { now = Date.now(), open = true, tz = TZ } = {}) {
  const [a, b] = bounds(ym, tz); let on = 0;
  for (const [from, to] of intervals) {
    const end = to === null || to === undefined ? (open ? b : Math.min(now, b)) : to;
    on += Math.max(0, Math.min(end, b) - Math.max(from, a));
  }
  return Math.min(1, on / (b - a));
}

/* ---------- a stay's income ---------- */
// before taxes: what the PMS calls the subtotal, else the nightly fare and the cleaning, else what was paid less its taxes
function grossOf(f) {
  const n = k => { const x = parseFloat(String(f[k] ?? '').replace(/[^0-9.-]/g, '')); return Number.isFinite(x) ? x : null; };
  const sub = n('Subtotal'), fare = n('AccommodationFare'), clean = n('CleaningFare') || 0, paid = n('TotalPaid'), tax = n('TotalTaxes') || 0;
  return sub !== null ? sub : fare !== null ? fare + clean : paid !== null ? paid - tax : 0;
}
const dayNum = d => Math.round(Date.parse(String(d).slice(0, 10) + 'T00:00:00Z') / 86400000);
// how many of a stay's nights fall in a month, and how many it has
function nights(checkIn, checkOut, ym) {
  const a = dayNum(checkIn), b = dayNum(checkOut); if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return { inMonth: 0, all: 0 };
  const m0 = dayNum(ym + '-01'), m1 = dayNum(addMonth(ym, 1) + '-01');
  return { inMonth: Math.max(0, Math.min(b, m1) - Math.max(a, m0)), all: b - a };
}
// a stay's income in a month: its income, spread evenly over its nights
const incomeIn = (stay, ym) => { const nt = nights(stay.in, stay.out, ym); return nt.all ? stay.gross * nt.inMonth / nt.all : 0; };

/* ---------- the rate ---------- */
const RATES = { commission: 2.5 };                           // percent, unless the ledger says otherwise
// the same for every property: how it is reached (`kind`) no longer changes it
const rateOf = (kind, rates = RATES) => r2(N(rates && rates.commission !== undefined ? rates.commission : RATES.commission));
// A rate as the ledger writes it ("2.5%", "2.5 %", "2,5%"): the percent, or null where it says none
const percentOf = v => { const m = /(\d+(?:[.,]\d+)?)/.exec(String(v ?? '')); if (!m) return null; const x = parseFloat(m[1].replace(',', '.')); return Number.isFinite(x) && x >= 0 && x <= 100 ? x : null; };

/* ---------- a month, added up ----------
   props: [{ id, title, kind: 'pms' | 'direct', intervals }]; stays: [{ prop, in, out, gross, currency }].
   → { month, props: [{ id, title, kind, rate, share, income: { currency: amount }, fee: { currency: amount } }], totals: { currency: { income, fee, props } } } */
function month(props, stays, ym, opts = {}) {
  const rows = props.map(p => ({ id: p.id, title: p.title, kind: p.kind, rate: rateOf(p.kind, opts.rates), share: share(p.intervals, ym, opts), income: {}, fee: {} }));
  const by = new Map(rows.map(r => [r.id, r]));
  for (const s of stays) {
    const r = by.get(s.prop); if (!r || !r.share) continue;
    const got = incomeIn(s, ym); if (!got) continue;
    const c = String(s.currency || '').toUpperCase() || 'USD';
    r.income[c] = (r.income[c] || 0) + got;
  }
  const totals = {};
  for (const r of rows) for (const c of Object.keys(r.income)) {
    r.income[c] = r2(r.income[c]); r.fee[c] = r2(r.income[c] * r.share * r.rate / 100);
    const t = totals[c] || (totals[c] = { income: 0, fee: 0, props: 0 }); t.income = r2(t.income + r.income[c]); t.fee = r2(t.fee + r.fee[c]); t.props++;
  }
  return { month: ym, props: rows.filter(r => r.share > 0), totals };
}

/* ---------- money ---------- */
const ZERO = new Set(['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF']);
const cents = (amount, currency) => Math.round(N(amount) * (ZERO.has(String(currency).toUpperCase()) ? 1 : 100));
const LEAST = 0.5;                                           // the least Stripe charges in most currencies: a fee below it is not invoiced
const money = (amount, currency) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: String(currency || 'USD').toUpperCase() }).format(N(amount)); } catch (e) { return N(amount).toFixed(2) + ' ' + currency; } };

// An invoice as a post's words: its first line, the sum, and a line a property
function invoiceText({ company, ym, currency, total }, rows) {
  const lines = [Sx('SayGenieInvoiceFor7spr', "Genie invoice for {}, {}", nameOf(ym), String(currency).toUpperCase()),
    total.props === 1 ? Sx('SayForOnEarnedBy1GenieProperty7rqg', "For {}: {}, on {} earned by 1 Genie property.", company, money(total.fee, currency), money(total.income, currency)) : Sx('SayForOnEarnedByGenieProperties44mf', "For {}: {}, on {} earned by {} Genie properties.", company, money(total.fee, currency), money(total.income, currency), total.props), ''];
  for (const r of rows) if (r.fee[currency]) lines.push('- ' + (r.share < 1 ? Sx('SayOfOfTheMonth97lt', "{}: {}% of {} × {}% of the month = {}", String(r.title).replace(/[@#]/g, ''), r.rate, money(r.income[currency], currency), Math.round(r.share * 1000) / 10, money(r.fee[currency], currency)) : Sx('SayOf6q4y', "{}: {}% of {} = {}", String(r.title).replace(/[@#]/g, ''), r.rate, money(r.income[currency], currency), money(r.fee[currency], currency))));
  return lines.join('\n');
}

// The words of a note that explains the commission, its figures worked out again: each says a pair of rates [Genie's, a property
// manager's] in percent, the amounts they come to on $10,000, what lies between the two, and which part one is of the other
const PARTS = { 2: () => Sx('SayOneHalf1cwl', "one-half"), 3: () => Sx('SayOneThird7uak', "one-third"), 4: () => Sx('SayOneQuarter0ggv', "one-quarter"), 5: () => Sx('SayOneFifth98zt', "one-fifth"), 6: () => Sx('SayOneSixth4uqb', "one-sixth"), 7: () => Sx('SayOneSeventh1kb7', "one-seventh"), 8: () => Sx('SayOneEighth36y0', "one-eighth"), 9: () => Sx('SayOneNinth1n2l', "one-ninth"), 10: () => Sx('SayOneTenth728h', "one-tenth") };
function restated(text, was, now) {
  const says = ([rate, typical]) => { const usd = x => '$' + Math.round(x * 100).toLocaleString('en-US'), ratio = Math.round(typical / rate * 1000) / 1000, part = PARTS[ratio] ? PARTS[ratio]() : Sx('SayAbout100ht', "about 1/{}", Math.round(ratio * 10) / 10);
    return [r2(rate) + '%', r2(typical) + '%', usd(rate), usd(typical), usd(typical - rate), part, part[0].toUpperCase() + part.slice(1)]; };
  const old = says(was), fresh = says(now), any = [...new Set(old)].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return String(text).replace(new RegExp('(?<![\\w.,$])(?:' + any + ')(?![\\w]|[.,]\\d)', 'g'), m => fresh[old.indexOf(m)]);      // in one pass, so a new figure is never taken for an old one
}

module.exports = { restated, TZ, monthOf, addMonth, daysIn, bounds, nameOf, share, grossOf, nights, incomeIn, RATES, rateOf, percentOf, month, cents, LEAST, money, invoiceText };
