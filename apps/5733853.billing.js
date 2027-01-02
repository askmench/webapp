// @ts-check
// App 5733853 on mench.com: Genie Billing (@GenieBilling). Genie Billing: what a company owes for the listings Genie works on.
//
// "They pay us a certain percentage of their total properties' monthly gross income to incentivize Genie to maximize
// that income for each property ... charged based on the number of active properties they have ... we calculate what
// percentage of that month we were active, and then we get that percentage of their total income ... 1.5% with a PMS
// connection ... 4.5% if they connect through ... Airbnb or Booking accounts directly, and they don't have a PMS ...
// a forecast of the last month, the current month, and the next month."
//
// This file is the arithmetic, with nothing of Mench or of Stripe in it (apps/5733853.js has those):
//   a property      a listing Genie was on for, that is not a unit of one Genie was on for too: a multi-unit's units
//                   earn for it
//   its income      the stays booked at it (and at its units), before taxes, each night counted in the month it falls
//                   in: a stay of 28 November to 3 December earns three nights in November and two in December
//   its share       of the month, the part Genie was on for it: on from the 11th of a 30-day month is 20 of 30 days.
//                   For this month and the next, Genie is taken to stay on to the month's end
//   its rate        the Genie Commission Rate, the same for every property, with a PMS or without:
//                   the value of @GenieCommissionRate's link under @TalkToGenieAI, 2.5%.
//   its income      is its top-line revenue: what guests paid for their stays before taxes (the nightly rate, cleaning
//                   and fees), before channel fees and expenses
//   its fee         rate × share × income, in the currency its stays were paid in
// How the three are worked out (a stay's income, its part in a month, and the fee) is said on Mench by #WorkOutWhatGenieCosts, each on a line of its own (sums.js), and followed from there: a month that is over
// is worked out as the line stood when it ended.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const zones = require('../zones');                             // a month begins at midnight where the company works
const { titles } = require('../listorder'), { unitsOf } = require('./20326');

const HOW = 'WorkOutWhatGenieCosts', sums = require('../skills').reads({ [HOW]: { sums: {
  IncomeOfAStay: 'PMSSubtotal, PMSAccommodationFare, PMSCleaningFare, PMSTotalPaid, PMSTotalTaxes', IncomeOfAMonth: 'IncomeOfAStay, NightsInThatMonth, PMSNights', GenieFeeOfAMonth: 'IncomeOfAMonth, PartOfTheMonthWithGenie, GenieCommissionRate' } } });
const N = v => Number(v) || 0;
const r2 = x => Math.round(x * 100) / 100;

/* ---------- months ---------- */
const addMonth = (ym, k) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + k, 1)); return d.toISOString().slice(0, 7); };
const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const bounds = (ym, zone) => [zones.startOf(ym + '-01', zone), zones.startOf(addMonth(ym, 1) + '-01', zone)];
const nameOf = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 15)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };

/* ---------- Genie's share of a month ----------
   intervals: [[from, to or null]] in milliseconds, when Genie was on. `open`: whether one still on is taken to stay on
   to the month's end (this month and the next); otherwise it counts up to `now`. */
function share(intervals, ym, { now = Date.now(), open = true, zone = 'UTC' } = {}) {
  const [a, b] = bounds(ym, zone); let on = 0;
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
  return sums.sum(HOW, 'IncomeOfAStay', { PMSSubtotal: n('Subtotal'), PMSAccommodationFare: n('AccommodationFare'), PMSCleaningFare: n('CleaningFare') || 0, PMSTotalPaid: n('TotalPaid'), PMSTotalTaxes: n('TotalTaxes') || 0 }) ?? 0;      // (the cleaning and the taxes nobody said are none)
}
const dayNum = d => Math.round(Date.parse(String(d).slice(0, 10) + 'T00:00:00Z') / 86400000);
// how many of a stay's nights fall in a month, and how many it has
function nights(checkIn, checkOut, ym) {
  const a = dayNum(checkIn), b = dayNum(checkOut); if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return { inMonth: 0, all: 0 };
  const m0 = dayNum(ym + '-01'), m1 = dayNum(addMonth(ym, 1) + '-01');
  return { inMonth: Math.max(0, Math.min(b, m1) - Math.max(a, m0)), all: b - a };
}
// the moment a month is over, where it is: how it was worked out then holds for it from then on
const over = (ym, { now = Date.now(), zone = 'UTC' } = {}) => { const end = bounds(ym, zone)[1]; return end <= now ? { at: end - 1 } : undefined; };
// a stay's income in a month: its income, spread over its nights
const incomeIn = (stay, ym, when = undefined) => { const nt = nights(stay.in, stay.out, ym); return nt.all && nt.inMonth ? sums.sum(HOW, 'IncomeOfAMonth', { IncomeOfAStay: stay.gross, NightsInThatMonth: nt.inMonth, PMSNights: nt.all }, when) ?? 0 : 0; };
const feeOf = (r, c) => ({ IncomeOfAMonth: r.income[c], PartOfTheMonthWithGenie: r.share, GenieCommissionRate: r.rate / 100 });      // what its line is given, of one listing in one currency

// Genie's fee on so much income of a month, of which it was on for that part, at that rate in percent: not rounded, as one part of a fee
const feeOn = (income, part, rate, when = undefined) => sums.sum(HOW, 'GenieFeeOfAMonth', { IncomeOfAMonth: income, PartOfTheMonthWithGenie: part, GenieCommissionRate: rate / 100 }, when) ?? 0;

/* ---------- the rate ---------- */
// The commission in percent, the same for every property: what Mench says (@GenieCommissionRate). Where it says none, none is charged
const rateOf = rates => r2(N((rates && rates.commission) || 0));
// A rate as Mench writes it ("2.5%", "2.5 %", "2,5%"): the percent, or null where it says none
const percentOf = v => { const m = /(\d+(?:[.,]\d+)?)/.exec(String(v ?? '')); if (!m) return null; const x = parseFloat(m[1].replace(',', '.')); return Number.isFinite(x) && x >= 0 && x <= 100 ? x : null; };

/* ---------- a month, added up ----------
   props: [{ id, title, kind: 'pms' | 'direct', intervals }]; stays: [{ prop, in, out, gross, currency }].
   → { month, props: [{ id, title, kind, rate, share, income: { currency: amount }, fee: { currency: amount } }], totals: { currency: { income, fee, props } } } */
function month(props, stays, ym, opts = {}) {
  const rows = props.map(p => ({ id: p.id, title: p.title, kind: p.kind, rate: rateOf(opts.rates), share: share(p.intervals, ym, opts), income: {}, fee: {} }));
  const by = new Map(rows.map(r => [r.id, r])), when = over(ym, opts);
  for (const s of stays) {
    const r = by.get(s.prop); if (!r || !r.share) continue;
    const got = incomeIn(s, ym, when); if (!got) continue;
    const c = String(s.currency || '').toUpperCase() || 'USD';
    r.income[c] = (r.income[c] || 0) + got;
  }
  const totals = {};
  for (const r of rows) for (const c of Object.keys(r.income)) {
    r.income[c] = r2(r.income[c]); r.fee[c] = r2(sums.sum(HOW, 'GenieFeeOfAMonth', feeOf(r, c), when) ?? 0);
    const t = totals[c] || (totals[c] = { income: 0, fee: 0, props: 0 }); t.income = r2(t.income + r.income[c]); t.fee = r2(t.fee + r.fee[c]); t.props++;
  }
  return { month: ym, props: rows.filter(r => r.share > 0), totals };
}

/* ---------- money ---------- */
const cents = (amount, currency) => unitsOf(Math.round(N(amount) * 100), currency);      // as Stripe counts it (apps/20326.js)
const BILLS = require('../numbers')({ least: 'SmallestFeeInvoiced' });                                           // the least Stripe charges in most currencies: a fee below it is not invoiced
const money = (amount, currency) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: String(currency || 'USD').toUpperCase() }).format(N(amount)); } catch (e) { return N(amount).toFixed(2) + ' ' + currency; } };

// An invoice as an intent's words: its first line, the sum, how a fee is worked out, and a line a property, in the order of their names: the same with its numbers in it (what it earned × the part of the month Genie
// was on, where it is not all of it, × the rate) = its fee. Where they are more than an intent holds, the smallest stand in one line together
const signless = title => String(title).replace(/([@#])(?=\S)/g, '$1 ').replace(/\s+/g, ' ').trim(), HOLDS = 18000;      // (a name in a line is words: a sign before it would make it a reference)
function invoiceText({ company, ym, currency, total, zone = 'UTC' }, rows) {
  const when = over(ym, { zone }), says = (r, h, v) => h === 'incomeofamonth' ? money(v, currency) : h === 'geniecommissionrate' ? r.rate + '%' : v < 1 ? Math.round(v * 1000) / 10 + '%' : '';
  const lines = [Sx('SayGenieInvoiceFor7spr', "{Genie} {invoice} for {}, {}", nameOf(ym), String(currency).toUpperCase()),
    total.props === 1 ? Sx('SayForOnEarnedBy1GenieListing6jip', "For {}: {}, on {} earned by 1 {Genie} {listing}.", signless(company), money(total.fee, currency), money(total.income, currency)) : Sx('SayForOnEarnedByGenieListings0r7x', "For {}: {}, on {} earned by {} {Genie} {listings}.", signless(company), money(total.fee, currency), money(total.income, currency), total.props), '', Sx('SayForEachListing5xyh', "For each {listing}: {}.", sums.formula(HOW, 'GenieFeeOfAMonth'))];
  const its = rows.filter(r => r.fee[currency]).map(r => ({ title: r.title, fee: r.fee[currency], line: '- ' + signless(r.title) + ': ' + sums.worked(HOW, 'GenieFeeOfAMonth', feeOf(r, currency), (h, v) => says(r, h, v), when) + ' = ' + money(r.fee[currency], currency) }));
  let room = HOLDS - lines.join('\n').length; const kept = new Set([...its].sort((a, b) => b.fee - a.fee).filter(r => (room -= r.line.length + 1) > 0)), rest = its.filter(r => !kept.has(r));
  lines.push(...its.filter(r => kept.has(r)).sort((a, b) => titles(a.title, b.title)).map(r => r.line)); if (rest.length) lines.push('- ' + Sx('SayMoreListings9k1b', "{} more {listings}", rest.length) + ' = ' + money(rest.reduce((sum, r) => sum + r.fee, 0), currency));
  return lines.join('\n');
}

// ...and those lines read back, for its PDF: it says what the intent says. Nothing but signs and figures is looked at: a listing is called what it is called. One that was worked out another way stands as it was worked out, where the income does
const LINES = [/^- (?<name>.+?): (?<income>[^×=]+?)(?: × (?<share>[\d.]+%))? × (?<rate>[\d.]+%) = (?<fee>[^×=]+)$/, /^- (?<name>.+?): (?<income>.*\d.*) = (?<fee>[^×=]*\d[^×=]*)$/, /^- (?<name>.+?) = (?<fee>[^×=]+)$/];
const linesOf = text => String(text || '').split('\n').map(l => { const m = LINES.reduce((got, re) => got || re.exec(l.trim()), null), g = m ? /** @type {any} */ (m).groups : null; return g ? { name: g.name, income: g.income || '', share: g.rate ? g.share || '100%' : '', rate: g.rate || '', fee: g.fee } : null; }).filter(Boolean);

// The words of an intent that explains the commission, its figures worked out again: each says a pair of rates [Genie's, a property
// manager's] in percent, the amounts they come to on $10,000, what lies between the two, and which part one is of the other
const PARTS = { 2: () => Sx('SayOneHalf1cwl', "one-half"), 3: () => Sx('SayOneThird7uak', "one-third"), 4: () => Sx('SayOneQuarter0ggv', "one-quarter"), 5: () => Sx('SayOneFifth98zt', "one-fifth"), 6: () => Sx('SayOneSixth4uqb', "one-sixth"), 7: () => Sx('SayOneSeventh1kb7', "one-seventh"), 8: () => Sx('SayOneEighth36y0', "one-eighth"), 9: () => Sx('SayOneNinth1n2l', "one-ninth"), 10: () => Sx('SayOneTenth728h', "one-tenth") };
function restated(text, was, now) {
  const says = ([rate, typical]) => { const usd = x => '$' + Math.round(x * 100).toLocaleString('en-US'), ratio = Math.round(typical / rate * 1000) / 1000, part = PARTS[ratio] ? PARTS[ratio]() : Sx('SayAbout100ht', "about 1/{}", Math.round(ratio * 10) / 10);
    return [r2(rate) + '%', r2(typical) + '%', usd(rate), usd(typical), usd(typical - rate), part, part[0].toUpperCase() + part.slice(1)]; };
  const old = says(was), fresh = says(now), any = [...new Set(old)].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return String(text).replace(new RegExp('(?<![\\w.,$])(?:' + any + ')(?![\\w]|[.,]\\d)', 'g'), m => fresh[old.indexOf(m)]);      // in one pass, so a new figure is never taken for an old one
}

module.exports = { HOW, formula: () => sums.formula(HOW, 'GenieFeeOfAMonth'), linesOf, restated, addMonth, daysIn, bounds, nameOf, share, grossOf, nights, incomeIn, feeOn, rateOf, percentOf, month, cents, get LEAST() { return BILLS.least; }, money, invoiceText };
