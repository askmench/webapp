// App 7930787 on mench.com: Pace Report (@PaceReport). Its arithmetic: nights, and nothing of the ledger. What Mench is, in full: https://mench.com/about
'use strict';
/* A day is a number here (dayNo), and a night the day it begins on.

   A unit is one home: { id, since, shut, stays, via }. `since`: the day of its first check-in there ever was; `shut`: the nights its calendar is closed with no booking, [[from, before]];
   `via`: the stays on other listings of the same home, which take its nights and are booked, cancelled and paid there. Each of `stays` { a, z, b, c, night, own, ch, h }: check-in, check-out, the day it was booked, the day it was cancelled (0: it stands), what a night of it earns (null: nobody
   says) and whether it earns nothing (`own`: an owner's own stay, which closes the nights and sells none).

   How a window stood on a day: a stay counts from the day it was booked until the day it was cancelled. So the same function says what is booked today, what was booked a
   year ago today for the same nights, and what was booked last Monday.

   The pace. Nights are booked over weeks: a home with a third of its next 90 nights booked may be early or late. How much of what sells in the end is sold so many days before the
   night is read from the homes' own past year (curveOf), and a goal then says how much of a window has to be booked by now (needOf). Behind and ahead are measured from that. */
const DAY = 864e5, YEAR = 364;                               // a year back, on the same day of the week
const dayNo = s => Math.round(Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') / DAY), dayOf = n => new Date(n * DAY).toISOString().slice(0, 10);
const weekday = n => (n + 4) % 7, isWeekend = n => weekday(n) === 5 || weekday(n) === 6;      // the nights of Friday and Saturday
const stood = (s, at) => s.b <= at && (!s.c || s.c > at), round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d, share = (a, b) => b ? round(a / b * 100) : null;

/* The homes behind what the bookings say (portfolio.js, paces): a listing's id → its unit, one with no stay where nothing was ever booked. What stands on a multi-unit itself is a stay in the first of its
   units that is free. Where a home is listed twice, or as a whole and by the room, a stay on one listing takes the night from the other too, and is told of only once. `of`: the stay as the bookings say it */
function unitsOf(got, today) {
  const by = new Map(got.listings.map(l => [l.id, l])), units = new Map(), no = s => s ? dayNo(s) : 0;
  const unit = id => units.get(id) || units.set(id, { id, since: 0, shut: (got.shut.get(id) || []).map(([a, z]) => [a ? no(a) : 0, z ? no(z) : today + 1000]), stays: [], via: [] }).get(id);
  for (const s of got.stays) { const a = no(s.a), z = no(s.z), u = unit(s.listing); u.stays.push({ a, z, b: Math.min(no(s.b), a), c: no(s.c), night: s.fare > 0 ? s.fare / (z - a) : null, own: s.none, ch: s.ch, h: s.h, cur: s.cur, of: s }); if (!s.c && (!u.since || a < u.since)) u.since = a; }
  const kids = id => got.listings.filter(l => l.up === id);
  for (const l of got.listings) if (l.multi && units.has(l.id)) for (const s of units.get(l.id).stays) { const free = kids(l.id).map(k => unit(k.id)).find(u => u.stays.every(x => x.c || x.z <= s.a || x.a >= s.z)); if (free) free.stays.push(s); }
  for (const { a, b } of got.closes) if (units.has(a) && units.get(a).stays.length && by.has(b) && !by.get(b).multi && !by.get(a).multi) { const u = unit(b), via = units.get(a).stays.filter(s => !s.own); u.via.push(...via); u.since = Math.min(u.since || Infinity, ...via.filter(s => !s.c).map(s => s.a)); if (u.since === Infinity) u.since = 0; }
  return unit;
}
/* The nights of these units from day `from` to before `to`, as they stood on day `at`, a number for each day: { open (could be sold), sold, paid (what the sold ones earn), priced
   (how many of them say what they earn) }. The closed nights are known as they are today, so they are only taken off where `at` is today (`shut`) */
function nightsOf(units, from, to, at, shut = true) {
  const n = Math.max(0, to - from), out = { from, open: new Array(n).fill(0), sold: new Array(n).fill(0), paid: new Array(n).fill(0), priced: new Array(n).fill(0) };
  for (const u of units) {
    const is = new Uint8Array(n);                            // 1: sold, 2: closed
    for (const list of [u.stays, u.via || []]) for (const s of list) if (s.a < to && s.z > from && stood(s, at)) for (let d = Math.max(s.a, from); d < Math.min(s.z, to); d++) {
      const i = d - from; if (is[i] === 1) continue;         // (two bookings on one night are one night)
      if (s.own) { is[i] = 2; continue; }
      is[i] = 1; out.sold[i]++; if (s.night !== null && list === u.stays) { out.paid[i] += s.night; out.priced[i]++; }
    }
    if (shut) for (const [a, z] of u.shut || []) for (let d = Math.max(a, from); d < Math.min(z, to); d++) if (!is[d - from]) is[d - from] = 2;
    for (let i = 0; i < n; i++) if (is[i] !== 2) out.open[i]++;
  }
  return out;
}
const sum = (list, a = 0, z = list.length) => { let t = 0; for (let i = a; i < z; i++) t += list[i]; return t; };
// a window of them in one: { nights, sold, booked (percent), rate (what a sold night earns), earned }
const windowOf = (x, a = 0, z = x.open.length) => { const open = sum(x.open, a, z), sold = sum(x.sold, a, z), priced = sum(x.priced, a, z), paid = sum(x.paid, a, z); return { nights: open, sold, booked: share(sold, open), rate: priced ? round(paid / priced, 2) : null, earned: round(paid, 2) }; };

/* How early nights sell: of the nights sold in the year before `today`, the part that was sold at least so many days before, for each number of days up to `most`; 1 for the night
   itself. null where there are too few of them to say (`least`) */
function curveOf(units, today, least, most = 120, span = 365) {
  const at = new Array(most + 1).fill(0); let all = 0;
  for (const u of units) for (const s of u.stays) if (!s.c && !s.own && s.a < today && s.z > today - span) for (let d = Math.max(s.a, today - span); d < Math.min(s.z, today); d++) { at[Math.max(0, Math.min(most, d - s.b))]++; all++; }
  if (all < least) return null;
  const out = new Array(most + 1); let left = 0; for (let d = most; d >= 0; d--) { left += at[d]; out[d] = left / all; }
  return out;
}
// How much of the next `days` nights has to be booked by now for this goal, in percent; null where nobody knows how early they sell
const needOf = (goal, curve, days, from = 0) => { if (!curve) return null; let t = 0; for (let d = from; d < from + days; d++) t += curve[Math.min(d, curve.length - 1)]; return round(goal * t / days); };
/* Where a window is heading, in percent: what is sold, and of each night still open the chance that it sells by its day, as it did for homes that end as booked as these do
   (`usual`, percent): the part of the open ones that sold after that many days before */
function headingOf(x, curve, usual) {
  if (!curve || usual === null) return null;
  const s = Math.min(0.97, Math.max(0.03, usual / 100)); let t = 0, all = 0;
  x.open.forEach((n, d) => { const c = curve[Math.min(d, curve.length - 1)]; all += n; t += x.sold[d] + (n - x.sold[d]) * s * (1 - c) / (1 - s * c); });
  return share(t, all);
}

// The open nights between two stays, or between a stay and nights that are closed, in runs no longer than `longest`, of the next `days`: [{ unit, a, z }]
function gapsOf(units, today, longest, days = 30) {
  const out = [];
  for (const u of units) {
    const all = [...u.stays, ...(u.via || [])], taken = d => all.some(s => s.a <= d && s.z > d && stood(s, today)) || (u.shut || []).some(([a, z]) => a <= d && z > d);
    for (let d = today; d < today + days;) { if (taken(d)) { d++; continue; } let z = d; while (z < today + days + longest && !taken(z)) z++; if (z - d <= longest && (d === today || taken(d - 1)) && taken(z)) out.push({ unit: u.id, a: d, z }); d = z; }
  }
  return out;
}

/* What was booked and what was cancelled on each of the `days` days up to and with `today`: { days: [{ day, booked, lost, paid }], booked, lost, stays, rate, lead, months, channels }, in nights.
   A stay is counted on the day it was booked, whether it stood since or not, and once more on the day it was cancelled. `lead`: how many days before check-in half of them were booked */
function pickupOf(units, today, days) {
  const from = today - days + 1, by = Array.from({ length: days }, (_, i) => ({ day: from + i, booked: 0, lost: 0, paid: 0 })), months = new Map(), channels = new Map(), leads = []; let stays = 0, paid = 0, priced = 0;
  const add = (map, key, k, n) => { const x = map.get(key) || map.set(key, { key, booked: 0, lost: 0 }).get(key); x[k] += n; };
  for (const u of units) for (const s of u.stays) if (!s.own) {
    const n = s.z - s.a, each = k => { add(channels, s.ch || '', k, n); for (let d = s.a; d < s.z; d++) add(months, dayOf(d).slice(0, 7), k, 1); };
    if (s.b >= from && s.b <= today) { const x = by[s.b - from]; x.booked += n; stays++; leads.push(Math.max(0, s.a - s.b)); if (s.night !== null) { x.paid += s.night * n; paid += s.night * n; priced += n; } each('booked'); }
    if (s.c && s.c >= from && s.c <= today) { by[s.c - from].lost += n; each('lost'); }
  }
  leads.sort((a, b) => a - b);
  return { days: by, booked: by.reduce((t, x) => t + x.booked, 0), lost: by.reduce((t, x) => t + x.lost, 0), stays, rate: priced ? round(paid / priced, 2) : null, lead: leads.length ? leads[Math.floor((leads.length - 1) / 2)] : null,
    months: [...months.values()].sort((a, b) => a.key < b.key ? -1 : 1), channels: [...channels.values()].sort((a, b) => b.booked - a.booked || b.lost - a.lost) };
}

/* Everything measured of what is priced together: { is, now, was, ahead, then, old, need30, need90, heading }. `is` holds the measures a rule may ask about, by what the code calls them, null where nobody knows; `now` and
   `was` the windows of 30 days back, and of 7, 30 and 90 ahead, today and as they stood a year ago for the same nights; `ahead` and `then` each of the
   next 90 nights the same two ways, and `old` the units there were a year ago. `market` and `price`: what the pricing tool said; `gap`: how many open nights are a gap at the most */
function measured({ units, goal, curve, market = {}, price = null, gap }, today) {
  const ahead = nightsOf(units, today, today + 90, today), back = nightsOf(units, today - 30, today, today, false), w = (x, n) => windowOf(x, 0, n);
  const old = units.filter(u => u.since && u.since <= today - YEAR), then = old.length ? nightsOf(old, today - YEAR, today - YEAR + 90, today - YEAR, false) : null, before = units.filter(u => u.since && u.since <= today - YEAR - 30);
  const now = { last30: windowOf(back), next7: w(ahead, 7), next30: w(ahead, 30), next90: w(ahead, 90) };
  const was = { last30: before.length ? windowOf(nightsOf(before, today - YEAR - 30, today - YEAR, today - YEAR, false)) : null, next7: then && w(then, 7), next30: then && w(then, 30), next90: then && w(then, 90) };
  const recent = nightsOf(units, today - 90, today, today, false), usual = windowOf(recent).booked, need30 = needOf(goal, curve, 30), need90 = needOf(goal, curve, 90), less = (a, b) => a === null || a === undefined || b === null || b === undefined ? null : round(a - b);
  const openOf = fits => { let open = 0, all = 0; for (let i = 0; i < 30; i++) if (fits(today + i)) { all += ahead.open[i]; open += ahead.open[i] - ahead.sold[i]; } return share(open, all); };
  const live = units.flatMap(u => [...u.stays, ...(u.via || [])]).filter(s => !s.own), booked = Math.max(0, ...live.filter(s => s.b <= today).map(s => s.b)), picked = pickupOf(units, today, 7), per = n => round(n / units.length);
  const p = price || {}, over = (a, b) => a > 0 && b > 0 ? round((a / b - 1) * 100) : null, sent = p.sent ? Math.max(0, today - p.sent) : null;
  const is = { last30: now.last30.booked, next7: now.next7.booked, next30: now.next30.booked, next90: now.next90.booked, market30: market.next30 ?? null,
    behind30: less(need30, now.next30.booked), behind90: less(need90, now.next90.booked), behindMarket: less(market.next30, now.next30.booked), behindYear: less(was.next30 && was.next30.booked, now.next30.booked),
    quiet: booked ? today - booked : null, picked: picked.booked, lost: picked.lost, open7: per(sum(ahead.open, 0, 7) - sum(ahead.sold, 0, 7)), gaps: sum(gapsOf(units, today, gap).map(g => g.z - g.a)), weekends: openOf(isWeekend), weekdays: openOf(d => !isWeekend(d)),
    overRecommended: over(p.base, p.recommended), room: over(p.base, p.min), unsent: sent, atMinimum: market.atMinimum ?? null, rate: now.next30.rate && was.next30 && was.next30.rate ? over(now.next30.rate, was.next30.rate) : null };
  return { is, now, was, ahead, then, old, need30, need90, heading: headingOf({ open: ahead.open.slice(0, 30), sold: ahead.sold.slice(0, 30) }, curve, usual) };
}

/* What to do about one line, by the rules that hold for it: [{ rule, why, does }], what is most worth doing first. A setting is moved by one rule alone: the one that moves it
   furthest. A new price stays between the lowest and the highest one the tool holds, as it will be once the other changes are made; one that would move nothing is left out. Where the tool
   sends no prices, moving one changes nothing: sending them comes first. And where every night costs the lowest price there is, only a lower minimum makes one cheaper */
const PRICES = ['base', 'min', 'max'];
function suggested(rules, holds, line) {
  const p = line.price || {}, found = [];
  for (const r of rules) { const why = holds(r, line.is); if (why) for (const d of r.does) { const x = p.sync === false && !['sync', 'look'].includes(d.key) ? null : movedBy(d, p); if (x && !(x.pct < 0 && line.is.atMinimum >= 100 && !['min', 'gapNights'].includes(x.key))) found.push({ rule: r, why, ...x }); } }
  const far = x => Math.abs(x.pct || 0), best = new Map(); for (const x of found) { const had = best.get(x.key); if (!had || far(x) > far(had)) best.set(x.key, x); }
  const min = best.has('min') ? best.get('min').to : p.min, max = best.has('max') ? best.get('max').to : p.max, base = best.get('base');
  if (base) { base.to = Math.min(max > 0 ? max : Infinity, Math.max(min > 0 ? min : 0, base.to)); base.pct = round((base.to / base.from - 1) * 100); if (base.to === base.from) best.delete('base'); }
  const by = new Map(); for (const x of best.values()) { const g = by.get(x.rule.id) || by.set(x.rule.id, { rule: x.rule, why: x.why, does: [] }).get(x.rule.id); g.does.push({ key: x.key, from: x.from, to: x.to, pct: x.pct }); }
  return [...by.values()];
}
// what one line of a rule comes to with these prices: { key, from, to, pct }, or null where there is nothing to move
function movedBy(d, p) {
  if (d.key === 'recommended') return p.base > 0 && p.recommended > 0 ? moved('base', p.base, p.base + (p.recommended - p.base) * (d.to ?? 100) / 100) : null;      // so much of the way to the price the tool recommends
  if (PRICES.includes(d.key)) return p[d.key] > 0 && (d.by || d.to) ? moved(d.key, p[d.key], d.to ?? p[d.key] * (1 + d.by / 100)) : null;
  if (d.key === 'sync') return p.sync === undefined || p.sync === null || p.sync === !!d.to ? null : { key: 'sync', from: p.sync, to: !!d.to, pct: 0 };
  return { key: d.key, from: null, to: d.to ?? null, pct: d.by || 0 };      // nights of their own, or a thing to look at
}
const moved = (key, from, to) => { const x = Math.round(to); return x === Math.round(from) ? null : { key, from, to: x, pct: round((x / from - 1) * 100) }; };
/* The nights a proposal is about: [{ day, stay }], of the next 7, 14 or 30, the ones that are still open. A night between two stays is let from as many nights as the gap has (`stay`), so
   that somebody can book it at all */
const NIGHTS = { soon: [7], fortnight: [14], weekendNights: [30, isWeekend], weekdayNights: [30, d => !isWeekend(d)] };
function nightsFor(key, line, today, gap) {
  if (key === 'gapNights') { const by = new Map(); for (const g of gapsOf(line.units, today, gap)) for (let d = g.a; d < g.z; d++) if (!by.has(d) || by.get(d) > g.z - g.a) by.set(d, g.z - g.a); return [...by].sort((a, b) => a[0] - b[0]).map(([day, stay]) => ({ day, stay })); }
  const [days, fits = () => true] = NIGHTS[key] || [0], out = []; for (let i = 0; i < days; i++) if (fits(today + i) && line.ahead.sold[i] < line.ahead.open[i]) out.push({ day: today + i, stay: 0 });
  return out;
}
// the nights still open that a goal needs by now, times what one costs: what is at stake, for the order of a list
const stakeOf = (line, rate) => line.is.behind30 > 0 && rate > 0 ? Math.round(line.is.behind30 / 100 * line.now.next30.nights * rate) : 0;

module.exports = { YEAR, dayNo, dayOf, weekday, isWeekend, stood, unitsOf, nightsOf, windowOf, curveOf, needOf, headingOf, gapsOf, pickupOf, measured, suggested, nightsFor, stakeOf, sum, share, round };
