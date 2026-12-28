// App 7966592 on mench.com: Reports (@HostReports): how the homes do, a month at a time. A tab of Financials. Owners (apps/7966593.js) goes by the same arithmetic.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. A month is added up from the stays as the bookings hold them (paces, portfolio.js), and the homes are built as Pace Report builds them (unitsOf, apps/7930787.pace.js), so that no
   two pages say different numbers:

     income             what guests pay before taxes, as Billing counts it: the nights, the cleaning and the fees. A stay over two months earns in each by its nights there
     occupancy          the nights sold out of the nights that could be. A home counts from its first stay, or from the day its PMS made it where none was ever booked, and one that is switched off until its last. The
                        nights its calendar is closed are taken off from today on: which were closed before, nobody says
     an average night   the nightly price of the nights sold, without the cleaning and the fees
     last year          the same month a year before. One that is not over yet is set beside what was booked of it by the same day last year, so that half a month never stands beside a whole one

   A home that is listed twice is one. Each currency is added up on its own: nothing is converted. Only the listings Genie is on for, for whoever may change their settings, as in Pace Report. */
const Sx = require('../say');
const P = require('./7930787.pace'), B = require('./5733853.billing'), MENU = require('./7966592.menus'), { titles } = require('../ledgerorder');
const VIEWS = Object.keys(MENU.ReportViews).filter(k => k !== '_'), isMonth = v => /^20\d{2}-(0[1-9]|1[0-2])$/.test(String(v || ''));
const put = (o, c, v) => { if (v) o[c] = (o[c] || 0) + v; }, cents = o => Object.fromEntries(Object.entries(o).map(([c, v]) => [c, Math.round(v * 100) / 100]).filter(x => x[1]));
const blank = () => ({ stays: 0, nights: 0, open: 0, slept: 0, income: {}, clean: {}, tax: {}, fare: {}, priced: {} });

/* The homes of a reading: [{ key, l: the listing it goes by, stays, unit, since, till, owners }]. The listings members say are one rental are one home. What stands on a multi-unit with no unit free for it is kept under
   the multi-unit, which has no nights of its own */
function homesOf(got, today) {
  const unit = P.unitsOf(got, today), on = got.listings.filter(l => !l.off), first = new Map(), rep = id => first.has(id) ? first.get(id) : id, groups = new Map();
  for (const { a, b } of got.ties || []) { const [x, y] = [rep(a), rep(b)].sort((p, q) => p - q); if (x !== y) for (const id of [a, b, y, ...[...first.keys()].filter(k => first.get(k) === y)]) first.set(id, x); }
  for (const l of on) { const k = l.multi ? l.id : rep(l.id); groups.set(k, [...(groups.get(k) || []), l]); }
  const given = new Set(on.filter(l => !l.multi).flatMap(l => unit(l.id).stays));
  return [...groups.values()].map(of => {
    const l = of.find(x => !x.inactive) || of[0], units = of.map(x => unit(x.id)), stays = units.flatMap(u => u.stays).filter(s => !l.multi || !given.has(s)), firsts = units.map(u => u.since).filter(Boolean), made = got.made.get(l.id);
    return { key: String(l.id), l, stays, unit: unit(l.id), owners: of.map(x => got.owners.get(x.id) || []).find(o => o.length) || [], since: l.multi ? Infinity : firsts.length ? Math.min(...firsts) : made ? P.dayNo(made) : today,
      till: of.every(x => x.inactive) ? Math.max(0, ...stays.filter(s => !s.c).map(s => s.z)) : Infinity };
  });
}
/* One month of these homes as it stood on day `at`: Map(a row's key → its row), '*' being all of it. `keyOf(home, stay)`: the row a home's nights go to, and that of a stay. `slept`: the nights of its stays */
function tally(homes, ym, { at, today, keyOf = () => '' }) {
  const from = P.dayNo(ym + '-01'), to = P.dayNo(B.addMonth(ym, 1) + '-01'), rows = new Map([['*', blank()]]), both = k => [rows.get('*'), rows.get(k) || rows.set(k, blank()).get(k)];
  for (const h of homes) {
    const a = Math.max(from, h.since), z = Math.min(to, h.till), cut = at === today ? Math.min(z, Math.max(a, today)) : z;
    if (z > a) for (const n of [P.nightsOf([h.unit], a, cut, at, false), P.nightsOf([h.unit], cut, z, at, true)]) for (const r of both(keyOf(h, null))) { r.open += P.sum(n.open); r.nights += P.sum(n.sold); }
    for (const s of h.stays) {
      const k = Math.min(s.z, to) - Math.max(s.a, from); if (k <= 0 || s.own || !P.stood(s, at)) continue;
      const part = k / (s.z - s.a), c = s.cur || '?';
      for (const r of both(keyOf(h, s))) { r.stays++; r.slept += k; put(r.income, c, s.of.gross * part); put(r.clean, c, s.of.clean * part); put(r.tax, c, s.of.tax * part); if (s.night !== null) { put(r.fare, c, s.night * k); put(r.priced, c, k); } }
    }
  }
  return new Map([...rows].map(([k, { fare, priced, ...r }]) => [k, { ...r, income: cents(r.income), clean: cents(r.clean), tax: cents(r.tax), rate: cents(Object.fromEntries(Object.entries(fare).map(([c, v]) => [c, v / priced[c]]))) }]));
}
const mainOf = income => (Object.entries(income).sort((a, b) => b[1] - a[1])[0] || [''])[0];
// what a row is worth beside the others: its income in the currency that brings in most, then the rest, then its nights
const worth = (r, main) => (r.income[main] || 0) * 1e6 + Object.values(r.income).reduce((a, v) => a + v, 0) + r.slept / 1e3;
/** A month, and the one a year before as it is to be seen beside it: { ym, prev, next, over, now, was }, each of the last two as `tally` gives them */
function beside(homes, ym, today, keyOf) {
  const month = P.dayOf(today).slice(0, 7), over = ym < month;
  return { ym, prev: B.addMonth(ym, -1), next: B.addMonth(ym, 1), over, now: tally(homes, ym, { at: today, today, keyOf }), was: tally(homes, B.addMonth(ym, -12), { at: over ? today : today - 365, today, keyOf }) };
}
// whose a home is, as one name: two owners of one home are one row
const ownerOf = h => ({ key: h.owners.map(o => o.h).sort().join(' '), name: h.owners.map(o => o.name).join(', '), owners: h.owners });

module.exports = ({ pub, portfolio }) => {
  /** The homes a member looks after, and what day it is there: { today, homes }, or what the page says where there are none to show @param {any} me */
  async function read(me, wait) {
    if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const got = await portfolio.paces(me, [], { wait, money: true }); if (!got) return { not: { ok: true, ready: true, loading: true } }; if (got.none || !got.any) return { not: { ok: true, ready: true, none: !!got.none, may: false } };
    const today = P.dayNo([...got.day.values()].sort()[0] || new Date().toISOString()); return { today, homes: homesOf(got, today) };
  }
  const monthAt = (ym, today) => isMonth(ym) ? ym : P.dayOf(today).slice(0, 7);
  const head = x => ({ ok: true, ready: true, may: true, ym: x.ym, prev: x.prev, next: x.next, over: x.over, total: x.now.get('*'), was: x.was.get('*') });

  // GET /api/hostreports?month=2026-12&view=homes|channels|owners|months
  const KEYS = { homes: h => h.key, channels: (h, s) => s ? s.ch || '?' : '', owners: h => ownerOf(h).key, months: () => '' };
  async function page(me, { month = '', view = '' } = {}) {
    const { not, today, homes } = await read(me); if (not) return not;
    const v = VIEWS.includes(view) ? view : VIEWS[0], x = beside(homes, monthAt(month, today), today, KEYS[v]), main = mainOf(x.now.get('*').income), by = new Map(homes.map(h => [v === 'owners' ? ownerOf(h).key : h.key, h]));
    const says = { homes: k => ({ h: by.get(k).l.h, name: by.get(k).l.t }), channels: k => ({ name: k === '?' ? '' : k }), owners: k => ownerOf(by.get(k)) }[v];
    const rows = v === 'months' ? Array.from({ length: 12 }, (_, i) => B.addMonth(x.ym, -i)).map(m => { const y = m === x.ym ? x : beside(homes, m, today); return { key: m, ...y.now.get('*'), was: y.was.get('*') }; })
      : [...x.now].filter(([k, r]) => k !== '*' && (v !== 'channels' ? r.open || r.stays : k)).map(([k, r]) => ({ key: k, ...says(k), ...r, ...(v === 'channels' ? { nights: r.slept } : {}), was: x.was.get(k) || blank() })).sort((a, b) => worth(b, main) - worth(a, main) || titles(String(a.name), String(b.name)));
    return { ...head(x), view: v, rows };
  }
  return { read, monthAt, head, page };
};
Object.assign(module.exports, { homesOf, tally, beside, ownerOf, mainOf, worth, blank });
