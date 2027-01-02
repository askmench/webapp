// App 9884069 on mench.com: Goals (@Goals). The numbers a key result takes by itself: what the stays, the ratings and the homes of whoever chose one say today. What Mench is, in full: https://mench.com/about
'use strict';
/* A key result whose intent references an entity under @KeyResultNumbers takes its number from there, and nobody types it: `@KeyResults 12 → 5 %` and under it `@CancellationRate`. What each of them counts is said by its own words on Mench, and reckoned here:

     cancelled   of the reservations that were to begin in the last days, how many were called off, in percent. One that was never confirmed is none of them
     occupancy   the nights sold of the nights that could be, in percent
     direct      of the nights slept, how many were booked with nobody between, in percent
     income      what guests pay for the nights of the last days before taxes, as Monthly Report counts it
     night       what a night brings in, without the cleaning and the fees
     made        the reservations made in the last days that stand
     length      how many nights a stay has, of those that began in the last days
     homes       the homes there are: one that is listed twice is one
     rating      what guests rated the homes on average, out of 10, in more days, since fewer rate than stay (@DaysOfRatingsInAKeyResult)
     ratings     how many rated them
     answered    of a hundred times a guest wrote, how often somebody answered in time (apps/11211337.answers.js)
     wait        within how many minutes half of them had their answer
     quick       of a hundred times somebody opened an app, how often it stood in time, on whatever they use (apps/3904955.slow.js). It is of the site and of no home, for whoever may run Mench Tests
     intime      of a hundred tasks that were made of emails, how many were done by the day the email names (apps/3904529.tasks.js). It needs no home either

   The last days are @DaysOfStaysInAKeyResult up to last night: what is still to come changes, and what is over stands. The homes and their stays are those of Monthly Report (read, apps/7966592.js), so that no two pages say different numbers; the ratings are those of
   Reviews. Of a goal of a project they are the homes of the connections shared with it, with one above it or under it; of a goal that names a home or a city, those alone; and of any other, all of them. They are read as whoever wrote the key result, who chose to show the number
   to everybody who reads the goal.

   Money is said in the currency the key result counts in, at the average rate of the day where a home earns in another (apps/7970176.js). */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { Refuse } = require('../publish'), mench = require('../interactions'), spaces = require('../spaces'), born = require('../born'), { made: kept } = require('../memory'), P = require('./7930787.pace'), { KeyResultNumbers: LIST } = require('./9884069.menus');
const MOST = require('../numbers')({ stays: 'DaysOfStaysInAKeyResult', ratings: 'DaysOfRatingsInAKeyResult', openings: 'DaysOfOpeningsLookedAt' }), N = Number, low = v => String(v ?? '').trim().toLowerCase(), KEYS = Object.keys(LIST).filter(k => k !== '_'), RATED = new Set(['rating', 'ratings']), ALONE = new Set(['quick', 'intime']), TOLD = { answered: 'soon', wait: 'half' };      // (ALONE: what is reckoned from no home; TOLD: what Guest Care says, and what it calls each)
// what each counts in, and with how many digits after the point. Those of MONEY count in a currency
const IN = { cancelled: ['%', 1], occupancy: ['%', 1], direct: ['%', 1], length: ['', 1], rating: [() => Sx('SayOf1058hi', "of 10"), 2], answered: ['%', 0], quick: ['%', 1], wait: [() => Sx('SayMinutes6hpg', "minutes"), 0], intime: ['%', 0] }, MONEY = new Set(['income', 'night']), round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

/** So much money of several currencies in one of them; null where one has no rate @param {Record<string, number>} money @param {string} cur @param {Map<string, { worth?: number }>} worth */
function inOne(money, cur, worth) { let t = 0; const to = (worth.get(cur) || {}).worth; for (const [c, v] of Object.entries(money)) { if (c === cur) { t += v; continue; } const of = (worth.get(c) || {}).worth; if (!of || !to) return null; t += v * of / to; } return t; }
/** What these homes say of the `days` nights before `today`: { key → [the number, from how many it is reckoned] }, null where there is nothing to reckon it from. `direct`: whether a channel is none; `cur`: the currency money is said in
 *  @param {any[]} homes @param {number} today @param {{ days: number, direct?: (ch: string) => boolean, worth?: Map<string, { worth?: number }>, cur?: string }} how */
function reckon(homes, today, { days, direct = () => false, worth = new Map(), cur = '' }) {
  const from = today - days, t = { open: 0, sold: 0, slept: 0, direct: 0, began: 0, off: 0, stays: 0, nights: 0, made: 0, priced: 0 }, income = {}, fare = {}, put = (o, c, v) => { o[c] = (o[c] || 0) + v; };
  for (const h of homes) {
    const a = Math.max(from, h.since), z = Math.min(today, h.till); if (z > a) { const n = P.nightsOf([h.unit], a, z, today, false); t.open += P.sum(n.open); t.sold += P.sum(n.sold); }
    for (const s of h.stays) {
      if (s.own) continue; const k = Math.min(s.z, today) - Math.max(s.a, from), c = s.cur || '?';
      if (k > 0 && !s.c) { t.slept += k; if (direct(s.ch)) t.direct += k; put(income, c, s.of.gross * k / (s.z - s.a)); if (s.night !== null) { put(fare, c, s.night * k); t.priced += k; } }
      if (s.a >= from && s.a < today) { t.began++; if (s.c) t.off++; else { t.stays++; t.nights += s.z - s.a; } } if (s.b > from && s.b <= today && !s.c) t.made++;
    }
  }
  const part = (n, of) => (of ? [n / of * 100, of] : null), money = (sum, of, by = 1) => { const v = of ? inOne(sum, cur, worth) : null; return v === null ? null : [v / by, of]; }, homes$ = homes.filter(h => !h.l.multi && !h.waits && h.till === Infinity).length;
  return { cancelled: part(t.off, t.began), occupancy: part(t.sold, t.open), direct: part(t.direct, t.slept), income: money(income, t.slept), night: money(fare, t.priced, t.priced || 1), made: homes.length ? [t.made, t.made] : null, length: t.stays ? [t.nights / t.stays, t.stays] : null, homes: homes.length ? [homes$, homes$] : null };
}
/** The currency these homes earn most in @param {any[]} homes @param {Map<string, { worth?: number }>} worth */
function mostIn(homes, worth) { const all = {}; for (const h of homes) for (const s of h.stays) if (!s.c && !s.own && s.cur) all[s.cur] = (all[s.cur] || 0) + s.of.gross * ((worth.get(s.cur) || {}).worth || 1); return (Object.entries(all).sort((a, b) => b[1] - a[1])[0] || [''])[0]; }

/* quick(me)  how the apps of this site opened, { share, opened, days }, or null for who may not know;  read(me, wait)  the homes of Monthly Report;  ratings(me, how)  a page of Reviews;  answered(me, { days, of })  how fast guests are answered;  emails(me, { days, space })  how many tasks of emails were done in time;  conns(me)  the connections a member reads;  direct(channels), key(channel)  which channels are none, and what the code calls one */
module.exports = ({ q, read, ratings, answered = async () => ({}), quick = async () => null, emails = async () => null, conns, direct = async () => new Set(), key = c => c, now = Date.now }) => {
  /** Over how many days a number looks back; undefined for how many homes there are, which looks back over none @param {string} k */
  const days = k => (k === 'homes' ? undefined : k === 'rating' ? MOST.ratings : k === 'quick' ? MOST.openings : MOST.stays);
  /** The entities that say a number: Map(id → what the code calls it) */
  const ids = () => kept('the numbers key results take by themselves', async () => { const at = await born.idsOf(q, KEYS.map(k => LIST[k])); return new Map(KEYS.map(k => [N(at[LIST[k].toLowerCase()]), k]).filter(x => x[0])); });
  /** The homes of a goal, as this member reads them: { homes, today, worth, one: these alone and not all of theirs } or { none } or { loading } @param {any} me @param {{ space?: number, of?: number[] }} goal @param {number} [wait] */
  async function homesOf(me, { space = 0, of = [] } = {}, wait) {
    const got = await read(me, wait).catch(e => { if (e instanceof Refuse) return { not: { none: true } }; throw e; }); if (got.not) return got.not.loading ? { loading: true } : { none: true }; let homes = got.homes, conn = null;
    if (space) { const p = await spaces.now(), near = new Set([N(space), ...spaces.under(p, N(space)), ...spaces.above(p, N(space))].map(N)); conn = (await conns(me)).filter(c => (c.spaces || []).some(id => near.has(N(id)))); const own = new Set(conn.flatMap(c => [c.id, ...(c.kin || [])]).map(N)); homes = homes.filter(h => h.keepers.some(k => own.has(N(k)))); }
    const its = of.length ? homes.filter(h => h.ids.some(id => of.map(N).includes(N(id)))) : []; let city = [];
    if (of.length && !its.length && homes.length) { const names = (await mench.entities(q, { id: of }, 'name')).map(u => low(u.name)).filter(Boolean); city = homes.filter(h => names.includes(low(String(h.city || '').split(',')[0]))); }
    const one = its.length ? its : city.length ? city : null; homes = one || homes; return homes.length ? { homes, today: got.today, worth: got.worth, channels: got.channels, one: !!one, conn } : { none: true };
  }
  // the ratings of these homes in the last `days`: [their average, how many], or null
  async function ratedIn(me, got, days) {
    const day = d => new Date(now() - d * 864e5).toISOString().slice(0, 10), r = await ratings(me, { tab: 'connections', from: day(days), to: day(0), ...(got.one ? { listing: got.homes.map(h => h.l.h).join(',') } : got.conn ? { connection: got.conn.map(c => c.handle).join(',') } : {}) }); if (!r || r.loading || !r.rolling) return r && r.loading ? undefined : null;
    return r.rolling.of ? [r.rolling.rating, r.rolling.of] : null;
  }
  /** What some of the numbers are for a goal: { list: [{ key, value, of, days, unit, sign }] }, each alone that can be reckoned; { loading } while the bookings are still being read, and { none } where there is no home. `cur`: the currency money is said in, else the one they earn most in
   *  @param {any} me @param {{ space?: number, of?: number[] }} goal @param {{ keys?: string[], cur?: string, wait?: number }} [how] */
  async function say(me, goal, { keys = KEYS, cur = '', wait } = {}) {
    const site = keys.includes('quick') ? await quick(me) : null, mail = keys.includes('intime') ? await emails(me, { days: MOST.stays, space: goal && goal.space }).catch(() => null) : null;
    const own = shown({ quick: site && [site.share, site.opened], intime: mail }, keys.filter(k => ALONE.has(k)), ''); keys = keys.filter(k => !ALONE.has(k)); if (!keys.length) return own.length ? { list: own } : { none: true };
    const got = await homesOf(me, goal, wait); if (!got.homes) return own.length && got.none ? { list: own } : got; const at = await direct(got.channels || new Map()).catch(() => new Set()), money = cur || mostIn(got.homes, got.worth), all = reckon(got.homes, got.today, { days: MOST.stays, direct: c => at.has(key(c)), worth: got.worth, cur: money });
    if (keys.some(k => TOLD[k])) { const v = await answered(me, { days: MOST.stays, of: got.one || got.conn ? new Set(got.homes.flatMap(h => h.ids).map(N)) : null }); if (v === undefined) return { loading: true }; for (const k of Object.keys(TOLD)) all[k] = (v && v[TOLD[k]]) || null; }
    for (const k of keys.filter(k => RATED.has(k))) { const v = await ratedIn(me, got, days(k)); if (v === undefined) return { loading: true }; all[k] = k === 'rating' ? v : v ? [v[1], v[1]] : [0, 0]; }
    return { list: shown(all, keys, money).concat(own) };
  }
  // each of these that could be reckoned, as a goal shows it: { key, value, of, days, unit, sign }
  const shown = (all, keys, money) => keys.filter(k => all[k]).map(k => { const [unit = '', digits = 0] = IN[k] || []; return { key: k, value: round(all[k][0], digits), of: all[k][1], days: days(k), unit: typeof unit === 'function' ? unit() : unit, sign: MONEY.has(k) ? money : '' }; });
  return { ids, say, days };
};
Object.assign(module.exports, { reckon, inOne, mostIn, KEYS });
