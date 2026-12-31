// App 5699101 on mench.com: People (@People): what homes like one earned, for whoever would like its owner as a homeowner. What Mench is, in full: https://mench.com/about
'use strict';
/* Of the homes somebody looks after, by the city they stand in and how many bedrooms they have: what one earned a month in the last year, what a night cost and how many nights were booked. It is what an estimate for a
   home like them rests on: the agent that makes one is told it (apps/5699954.lookin.js), and so is the page that asks an owner about their home (apps/5699101.pages.js).

   A home counts where its first stay began at least LEAST.nights ago. Its nights are counted from then on, a year back at the most, and what they earned is the fare of the stay alone: no cleaning, no taxes. Where fewer
   than LEAST.homes are alike no number is said (`few`): a stranger who asks for an estimate is never told what one home earned. The arithmetic of nights is the Pace Report's (apps/7930787.pace.js). */
const P = require('./7930787.pace');
const LEAST = require('../numbers')({ nights: 'NightsAnEstimateRestsOn', homes: 'HomesAnEstimateRestsOn' });
const N = Number, YEAR = 365, MONTH = YEAR / 12, KEPT = 6 * 3600000;
const cityOf = where => String(where || '').split(',')[0].trim(), low = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const round = v => { const k = v >= 1000 ? 50 : 10; return Math.round(v / k) * k; };      // an estimate is no invoice: the next 50, or the next 10 of a small one

/** Each home for itself, out of what the bookings say (paces, apps/3900176.js): [{ id, city, beds, cur, nights, sold, rate, month }] */
function each(got) {
  const today = P.dayNo([...got.day.values()].sort()[0] || new Date().toISOString()), unit = P.unitsOf(got, today), out = [];
  for (const l of got.listings) { if (l.multi || l.off || l.inactive || !l.where) continue; const u = unit(l.id), from = Math.max(today - YEAR, u.since || today), nights = today - from; if (nights < LEAST.nights) continue;
    const w = P.windowOf(P.nightsOf([u], from, today, today, false)); if (!w.sold || !w.earned) continue; const cur = (u.stays.find(s => s.cur) || {}).cur || l.cur; if (!cur) continue;
    out.push({ id: l.id, city: cityOf(l.where), beds: l.beds === null || l.beds === undefined ? null : N(l.beds), cur, nights, sold: w.sold, rate: w.rate, month: w.earned / nights * MONTH }); }
  return out;
}
const at = (list, share) => { const s = [...list].sort((a, b) => a - b), i = (s.length - 1) * share, a = Math.floor(i); return s[a] + (s[Math.min(a + 1, s.length - 1)] - s[a]) * (i - a); };
/** Several homes as one line: { homes, low, middle, high (a month), rate, booked (percent), cur }, or { homes, few: true } where they are too few to say. In the money most of them earn */
function summed(some) {
  const by = new Map(); for (const x of some) by.set(x.cur, [...(by.get(x.cur) || []), x]); const list = [...by.values()].sort((a, b) => b.length - a.length)[0] || []; if (list.length < LEAST.homes) return { homes: list.length, few: true };
  const months = list.map(x => x.month), nights = list.reduce((t, x) => t + x.nights, 0), sold = list.reduce((t, x) => t + x.sold, 0);
  return { homes: list.length, low: round(at(months, 0.25)), middle: round(at(months, 0.5)), high: round(at(months, 0.75)), rate: Math.round(at(list.map(x => x.rate), 0.5)), booked: Math.round(sold / nights * 100), cur: list[0].cur };
}
/** What a home in this city with so many bedrooms could earn, by the ones like it; where those are too few, by the ones with a bedroom more or less (`near`) */
function like(homes, city, beds) {
  const there = homes.filter(x => low(x.city) === low(city)), same = summed(there.filter(x => x.beds === N(beds))); if (!same.few) return same;
  const near = summed(there.filter(x => x.beds !== null && Math.abs(x.beds - N(beds)) <= 1)); return near.few ? { homes: same.homes, few: true } : { ...near, near: true };
}
/** Every city and size with enough of them, the most first: [{ city, beds, ... }] */
function table(homes) {
  const by = new Map(); for (const x of homes) if (x.beds !== null) { const k = x.city + '|' + x.beds; by.set(k, [...(by.get(k) || []), x]); }
  return [...by.values()].map(some => ({ city: some[0].city, beds: some[0].beds, ...summed(some) })).filter(x => !x.few).sort((a, b) => b.homes - a.homes || a.city.localeCompare(b.city) || a.beds - b.beds);
}
/** The cities where enough of these homes are for a number to be said at all, the most homes first */
function cities(homes) { const by = new Map(); for (const x of homes) if (x.city) by.set(x.city, (by.get(x.city) || 0) + 1); return [...by].filter(([, n]) => n >= LEAST.homes).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(x => x[0]); }

/* `paces`: the stays of a member's homes (apps/3900176.js) */
module.exports = ({ paces, now = Date.now }) => {
  const kept = new Map();      // by the member: a year of nights is counted anew every few hours
  /** the homes of this member, each for itself. null while their bookings are still being read */
  async function of(me) {
    const had = kept.get(N(me.id)); if (had && now() - had.at < KEPT) return had.homes; const got = await paces(me, [], {}); if (!got) return null; const homes = got.none ? [] : each(got);
    kept.set(N(me.id), { at: now(), homes }); if (kept.size > 50) kept.delete(kept.keys().next().value); return homes;
  }
  return { of, like: async (me, city, beds) => { const homes = await of(me); return homes && like(homes, city, beds); }, table: async me => { const homes = await of(me); return homes && table(homes); } };
};
require('../numbers').live(module.exports, { each, summed, like, table, cities });
