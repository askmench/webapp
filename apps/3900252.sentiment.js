// @ts-check
// App 3900252 on mench.com: Reviews (@Reviews, born @Channels). How guests feel about their stays, added up: what the tab Sentiment shows.
// What Mench is, in full: https://mench.com/about
'use strict';
/* It needs no database. apps/3900176.js reads the reviews, narrows them by what was chosen, and hands them over in the order they are ranked in.

   A review as it comes here:
     value      the rating of the whole stay, out of 10
     sub        what else its site asks for, each out of 10, by the number of its field: { 7123: 9, 7127: 10 }. Which fields count is Mench's (@ReviewCategories). Airbnb asks for some of them, Booking.com for others
     wrote      when the guest wrote it, and `came`, when their PMS received it from the booking site, 0 where that was not brought in. Instants, as numbers
     at         which of the two it is ranked by (received)
     site       the booking site
     ticked     what the guest ticked beside their scores, which Airbnb alone offers: [{ id, name, feel: 1 it pleased them, -1 it did not }]
     reasons    what an AI model read in its words: [{ p: a pattern, feel: 1 praised, -1 missed }]

   What it counts over is a span: { size } for the latest so many, or { from, to } for some days, either of them open. A number is beside what it was in the span just before, as long, wherever that holds at
   least half as many reviews: fewer would say more about who happened to write than about the homes. */
const COUNTS = require('../numbers')({ arrive: 'DaysAReviewTakesToArrive', judged: 'ReviewsAListingIsJudgedBy', worst: 'WorstReviewsShown', lowest: 'LowestListingsShown', weeks: 'DaysShownByTheWeek', months: 'DaysShownByTheMonth' });
const DAY = 86400000, N = Number;
/** @typedef {{ value: number, sub: Record<string, number>, at: number, wrote: number, came?: number, site?: string, reasons?: { p: number, feel: number }[], ticked?: { id: number, name: string, feel: number }[], intent?: number }} Review */
/** @typedef {{ size?: number, from?: Date | number | null, to?: Date | number | null }} Span */

const mean = (/** @type {number} */ sum, /** @type {number} */ n) => (n ? Math.round(sum / n * 100) / 100 : null);
const average = (/** @type {Review[]} */ rows) => mean(rows.reduce((t, x) => t + x.value, 0), rows.length);

/** When a review counts as received: the day its PMS got it, which on Airbnb is up to two weeks after it was written. One that took longer than a review does came in with a listing that was connected later, with
    all it ever had: its day is the day it was written, or the reviews of years ago would stand among the latest @param {number} wrote @param {number} came */
const received = (wrote, came) => (came && came >= wrote - DAY && came - wrote <= COUNTS.arrive * DAY ? came : wrote || came || 0);

/** What of these reviews is in the span, and what in the one before it. They stand latest first, by `at` @param {Review[]} ranked @param {Span} span @param {number} [now] */
function split(ranked, span, now = Date.now()) {
  if (span.size) return { on: ranked.slice(0, span.size), before: ranked.slice(span.size, span.size * 2) };
  const from = span.from ? N(span.from) : null, to = span.to ? N(span.to) : null, long = from === null ? 0 : (to === null ? now : to) - from;
  return { on: ranked.filter(x => (from === null || x.at >= from) && (to === null || x.at < to)), before: from !== null && long > 0 ? ranked.filter(x => x.at >= from - long && x.at < from) : [] };
}
// (whether the span before says enough to be compared with)
const says = (/** @type {number} */ before, /** @type {number} */ on) => before > 0 && before * 2 >= on;

/** Each category: how many rated it, what it comes to, what it was in the span before, and which sites asked for it. The best first @param {Review[]} on @param {Review[]} [before] */
function categories(on, before = []) {
  const sum = (/** @type {Review[]} */ rows) => { const m = new Map(); for (const x of rows) for (const [k, v] of Object.entries(x.sub)) { const t = m.get(k) || { n: 0, sum: 0, sites: new Set() }; t.n++; t.sum += v; t.sites.add(x.site || ''); m.set(k, t); } return m; };
  const now = sum(on), was = sum(before);
  return [...now].map(([k, t]) => { const w = was.get(k) || { n: 0, sum: 0 }; return { key: k, n: t.n, rating: /** @type {number} */ (mean(t.sum, t.n)), was: says(w.n, t.n) ? mean(w.sum, w.n) : null, sites: [...t.sites] }; })
    .sort((a, b) => b.rating - a.rating || b.n - a.n);
}

/* ---------- over time ---------- */
const UNITS = ['week', 'month', 'quarter'], POINTS = 60;      // (POINTS: what a chart as wide as a page can tell apart)
/** the day an instant falls on, on a clock: a function, since thousands are asked for @param {string} [tz] */
function dayOn(tz) {
  let f; try { f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }); } catch (e) { f = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }); }
  return (/** @type {number} */ t) => f.format(new Date(t));
}
/** the first day of the week, the month or the quarter a day is in. A week begins on Monday @param {string} day @param {string} unit @param {number} [on] how many of them later */
function startOf(day, unit, on = 0) {
  const [y, m, d] = day.split('-').map(N), t = unit === 'week' ? new Date(Date.UTC(y, m - 1, d - (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7 + 7 * on)) : unit === 'quarter' ? new Date(Date.UTC(y, Math.floor((m - 1) / 3) * 3 + 3 * on, 1)) : new Date(Date.UTC(y, m - 1 + on, 1));
  return t.toISOString().slice(0, 10);
}
/** weeks for so many days or less, months for so many or less, quarters for longer @param {number} days */
const unitFor = days => (days <= COUNTS.weeks ? 'week' : days <= COUNTS.months ? 'month' : 'quarter');
/** How the rating, and each category, moves: { unit, starts: [the first day of each stretch], whole: [[average, how many]], of: { category: the same } }. A stretch nobody rated is [null, 0]. Asked for weeks over so
    long that they would run into each other, it says months @param {Review[]} on @param {{ unit?: string, tz?: string }} [how] */
function trend(on, { unit = '', tz = 'UTC' } = {}) {
  if (!on.length) return { unit: UNITS.includes(unit) ? unit : 'week', starts: [], whole: [], of: {} };
  const day = dayOn(tz), at = on.map(x => x.at), first = Math.min(...at), last = Math.max(...at);
  let by = UNITS.includes(unit) ? unit : unitFor((last - first) / DAY), starts = /** @type {string[]} */ ([]);
  for (;;) { const end = startOf(day(last), by); starts = [startOf(day(first), by)]; while (starts[starts.length - 1] < end && starts.length <= POINTS) starts.push(startOf(starts[0], by, starts.length)); if (starts.length <= POINTS || by === 'quarter') break; by = UNITS[UNITS.indexOf(by) + 1]; }
  const place = new Map(starts.map((s, i) => [s, i])), line = () => starts.map(() => [0, 0]), whole = line(), of = /** @type {Record<string, number[][]>} */ ({});
  for (const x of on) { const i = place.get(startOf(day(x.at), by)); if (i === undefined) continue; whole[i][0] += x.value; whole[i][1]++; for (const [k, v] of Object.entries(x.sub)) { const l = of[k] || (of[k] = line()); l[i][0] += v; l[i][1]++; } }
  const said = (/** @type {number[][]} */ l) => l.map(([sum, n]) => [mean(sum, n), n]);
  return { unit: by, starts, whole: said(whole), of: Object.fromEntries(Object.entries(of).map(([k, l]) => [k, said(l)])) };
}

/* ---------- what they write about, and where to look first ---------- */
/** What they ticked beside their scores, the one most of them did first, and of how many reviews any of it is @param {Review[]} on */
function ticked(on) {
  const m = new Map(); let of = 0;
  for (const x of on) { if ((x.ticked || []).length) of++; for (const { id, name, feel } of x.ticked || []) { const t = m.get(id) || { id, name, feel, n: 0 }; t.n++; m.set(id, t); } }
  return { of, list: [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)) };
}
/** For each pattern an AI model read in their words: how many reviews praise it, and how many miss it. The one written about most first @param {Review[]} on @param {{ id: number }[]} patterns */
function written(on, patterns) {
  const of = new Map(patterns.map(p => [p.id, { praised: 0, missed: 0 }])); let read = 0;
  for (const x of on) { const seen = new Set(); let any = false; for (const z of x.reasons || []) { const t = of.get(z.p), key = z.p + ':' + z.feel; if (!t || seen.has(key)) continue; seen.add(key); any = true; if (z.feel > 0) t.praised++; else t.missed++; } if (any) read++; }
  return { read, of: patterns.map(p => ({ id: p.id, .../** @type {{ praised: number, missed: number }} */ (of.get(p.id)) })).filter(p => p.praised || p.missed).sort((a, b) => b.praised + b.missed - a.praised - a.missed || b.missed - a.missed) };
}
/** the reviews to read first: the lowest, and of two that are as low the newer. A 10 is none of them @param {Review[]} on */
const worst = on => [...on].filter(x => x.value < 10).sort((a, b) => a.value - b.value || b.at - a.at).slice(0, COUNTS.worst);
/** The homes guests rate lowest, by the average of their reviews: [{ id, n, rating }]. One or two reviews say little of a home, so those with more are looked at, as long as there are any @param {Review[]} on @param {(x: any) => number} homeOf */
function lowest(on, homeOf) {
  const of = new Map(); for (const x of on) { const id = homeOf(x); if (!id) continue; const t = of.get(id) || { id, n: 0, sum: 0 }; t.n++; t.sum += x.value; of.set(id, t); }
  const all = [...of.values()].map(t => ({ id: t.id, n: t.n, rating: /** @type {number} */ (mean(t.sum, t.n)) })), known = all.filter(x => x.n >= COUNTS.judged);
  return (known.length ? known : all).filter(x => x.rating < 10).sort((a, b) => a.rating - b.rating || b.n - a.n).slice(0, COUNTS.lowest);
}

/** The order of the table: by `came`, `wrote`, `rating` or a category, the latest or the lowest first, turned round by `turn`. A review that says nothing of it stands last either way @param {Review[]} rows @param {string} by @param {boolean} [turn] */
function sorted(rows, by, turn = false) {
  const time = by === 'came' || by === 'wrote', of = (/** @type {any} */ x) => (time ? (by === 'came' ? x.came || x.wrote : x.wrote) : by === 'rating' ? x.value : x.sub[by]), way = (time ? -1 : 1) * (turn ? -1 : 1);
  return [...rows].sort((a, b) => { const p = of(a), q = of(b); return (p === undefined ? 1 : 0) - (q === undefined ? 1 : 0) || (p === undefined ? 0 : (p - q) * way) || b.at - a.at; });
}
const SORTS = ['came', 'wrote', 'rating'];      // beside whatever they rated

module.exports = { SORTS, UNITS, average, received, split, says, categories, dayOn, startOf, unitFor, trend, ticked, written, worst, lowest, sorted };
