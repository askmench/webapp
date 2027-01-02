// App 5699101 on mench.com: People (@People): what homes like one earned, for whoever would like its owner as a homeowner. What Mench is, in full: https://mench.com/about
'use strict';
/* Of the homes somebody looks after, by the city they stand in and how many bedrooms they have: what one earned a month in the last year, what a night cost and how many nights were booked. It is what an estimate for a
   home like them rests on: the agent that makes one is told it (apps/5699954.lookin.js), and so is the page that asks an owner about their home (apps/5699101.pages.js).

   A home   is a listing of a whole home: of one of the room types under @RoomTypesOfAWholeHome, since a room in somebody's home earns far less than one. One that is listed more than once is one home, and each of its stays
            counts once (homesIn). It counts while one of its listings is on for Genie, active and shown to guests, and where its first stay began at least LEAST.nights ago
   earned   the fare of its stays alone, no cleaning and no taxes, over the nights it could be booked: from that first stay on, a year back at the most, without those its owner stayed there themselves, and those that another
            listing of the same place took, as a whole house does those of its suites
   too few  where fewer than LEAST.homes are alike, each in a place of its own, no number is said (`few`): a stranger who asks for an estimate is never told what one home earned

   The arithmetic of nights is the Pace Report's (apps/7930787.pace.js). */
const mench = require('../interactions'), { made } = require('../memory'), P = require('./7930787.pace'), { joined, alike } = require('./3900242'), { INCLUDE } = require('../ids');
const LEAST = require('../numbers')({ nights: 'NightsAnEstimateRestsOn', homes: 'HomesAnEstimateRestsOn' });
const N = Number, YEAR = 365, MONTH = YEAR / 12, DAY = 86400000, WHOLE = 'RoomTypesOfAWholeHome';
const cityOf = where => String(where || '').split(',')[0].trim(), low = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const round = v => { const k = v >= 1000 ? 50 : 10; return Math.round(v / k) * k; };      // an estimate is no invoice: the next 50, or the next 10 of a small one

/** The listings of whole homes, those of one home together: [{ its: its listings, the one with the most bedrooms first, place: what stands for all that is listed of the same place }]. `whole`: the room types of a whole home, by
    name; null where nobody said which. Two that close one another are one home where they are of one size, or close with all the same others: a home that is offered with three bedrooms, and with two (alike, apps/3900242.js) */
function homesIn(got, whole = null) {
  const rooms = got.rooms || new Map(), is = l => { const has = rooms.get(l.id) || []; return !whole || !has.length || has.some(x => whole.has(low(x))); }, at = new Map(got.listings.filter(l => !l.multi && l.where && is(l)).map(l => [l.id, l]));
  const shut = got.closes.filter(l => l.kind === 'CalendarSync' && at.has(l.a) && at.has(l.b)), place = joined(shut), more = alike([...at.values()].map(l => [l]), shut, () => null).map(x => x.homes.flat()), one = new Set(more.flat().map(l => l.id));
  return [...more, ...[...at.values()].filter(l => !one.has(l.id)).map(l => [l])].map(its => ({ its: its.sort((a, b) => N(b.beds) - N(a.beds)), place: place(its[0].id) }));
}
/** Each home for itself, out of what the bookings say (paces, apps/3900176.js): [{ ids: its listings, place, city, beds, cur, nights: how many it could be booked, sold, rate, month }] */
function each(got, whole = null) {
  const today = P.dayNo([...got.day.values()].sort()[0] || new Date().toISOString()), unit = P.unitsOf(got, today), hidden = got.unlisted || new Set(), out = [];
  for (const { its, place } of homesIn(got, whole)) {
    if (!its.some(l => !l.off && !l.inactive && !l.waits && !hidden.has(l.id))) continue;
    const all = its.map(l => unit(l.id)), own = all.flatMap(u => u.stays), mine = new Set(own.map(s => s.h)), first = own.filter(s => !s.c).reduce((t, s) => Math.min(t, s.a), today);
    const away = all.flatMap(u => u.via).filter(s => !mine.has(s.h)).map(s => ({ ...s, own: true }));      // (a night another listing took: closed, as one its owner stayed there)
    const w = P.windowOf(P.nightsOf([{ stays: [...own, ...away] }], Math.max(today - YEAR, first), today, today, false)), { beds, where } = its[0], { cur } = own.find(s => s.cur) || its[0]; if (w.nights < LEAST.nights || !w.sold || !w.earned || !cur) continue;
    out.push({ ids: its.map(l => l.id), place, city: cityOf(where), beds: beds === null || beds === undefined ? null : N(beds), cur, nights: w.nights, sold: w.sold, rate: w.rate, month: w.earned / w.nights * MONTH });
  }
  return out;
}
const at = (list, share) => { const s = [...list].sort((a, b) => a - b), i = (s.length - 1) * share, a = Math.floor(i); return s[a] + (s[Math.min(a + 1, s.length - 1)] - s[a]) * (i - a); };
/** Several homes as one line: { homes, low, middle, high (a month), rate, booked (percent), cur }, or { homes, few: true } where they are too few to say. In the money most of them earn */
function summed(some) {
  const by = new Map(); for (const x of some) by.set(x.cur, [...(by.get(x.cur) || []), x]); const list = [...by.values()].sort((a, b) => b.length - a.length)[0] || [], places = new Set(list.map(x => x.place)).size; if (places < LEAST.homes) return { homes: places, few: true };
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
module.exports = ({ q, born, paces }) => {
  const types = async () => { const list = N(await born.idOf(q, WHOLE).catch(() => 0)), rows = list ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, `coalesce(nullif(u.name, ''), u.handle) AS name`) : []; return rows.length ? new Set(rows.map(r => low(r.name))) : null; };
  /** the homes of this member, each for itself. null while their bookings are still being read. (A year of nights takes a moment to count: what was counted last is given meanwhile) */
  const of = me => made('what each home of ' + N(me.id) + ' earned in a year', async () => { const got = await paces(me, [], {}); return !got ? null : got.none ? [] : each(got, await types()); }, { behind: true, lasts: homes => (homes ? DAY : 0) });
  return { of, like: async (me, city, beds) => { const homes = await of(me); return homes && like(homes, city, beds); }, table: async me => { const homes = await of(me); return homes && table(homes); } };
};
require('../numbers').live(module.exports, { each, summed, like, table, cities });
