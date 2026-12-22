// Pricing (@Pricing): what each home asks for a night and how booked it is. Its files carry this working name until the app's user has its id on mench.com.
/* Pricing (Shervin, 9 December 2026: "ordered by their occupancy over the next 30 days, low to high, across both connections";
   18 December 2026, 6:07 am; 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"). What Mench is: https://mench.com/about

   The homes Genie is on for, the least booked first: how much of the next 30 nights and the next 7 is booked beside the market,
   how many nights are free, the base price with the one the pricing tool recommends, and the range it may move in. It reads what
   the PMS brought in (portfolio.js stayBook) and what the member's pricing tool says as it stands (apps/3900164.js occupancy, kept
   ten minutes and never written). It changes no price: that is done in the pricing tool.

     a line     a listing the tool prices: a home, or a building, whose homes are priced together
     free       the nights of the next 30 no booking is on, over the homes of the line
     its flags  what needs a look (@PricingFlags): well behind its market, a base price far from the one recommended, prices that
                stopped going out, or no pricing tool at all
     the number beside it in the menu: how much of the next 30 nights is booked, in percent */
'use strict';
const C = require('./checkout');
const FAR = { market: 10, base: 0.1, days: 2 };           // points behind the market; off the recommended base; days since prices last went out
const nightsIn = (s, a, b) => Math.max(0, Math.round((Math.min(Date.parse(s.out), Date.parse(b)) - Math.max(Date.parse(s.in), Date.parse(a))) / 864e5));
const pct = (a, b) => b ? Math.round(a / b * 100) : null;

// what needs a look about a line the tool prices
function flagsOf(r, now) {
  const out = [], sent = Date.parse(r.pushedAt || '');
  if (r.booked30 !== null && Number.isFinite(r.market) && r.market - r.booked30 >= FAR.market) out.push('behind');
  if (r.base > 0 && r.recommended > 0 && Math.abs(r.recommended / r.base - 1) > FAR.base) out.push('base');
  if (r.syncing === false || (Number.isFinite(sent) && now - sent > FAR.days * 864e5)) out.push('stale');
  return out;
}

module.exports = ({ portfolio, pms, now = Date.now, log = () => {} }) => {
  // the homes with how many of their coming nights are booked: Map(home handle → { h, t, parent, ph, n30, n7, last })
  function coming(book) {
    const today = C.todayIn(now()), in7 = C.addDays(today, 7), in30 = C.addDays(today, 30), by = new Map();
    for (const h of book.homes) if (h.on && !h.multi) by.set(h.id, { h: h.h, t: h.t, parent: h.parent, ph: h.ph, n30: 0, n7: 0, last: '' });
    for (const s of book.stays) { const x = by.get(s.at); if (!x) continue; if (s.booked > x.last) x.last = s.booked; if (s.out > today && s.in < in30) { x.n30 += nightsIn(s, today, in30); x.n7 += nightsIn(s, today, in7); } }
    return [...by.values()];
  }
  // GET /api/pricing
  async function page(site, me, { fresh } = {}) {
    if (!me) return { signin: true };
    const book = await portfolio.stayBook(me);
    if (!book) return { ok: true, loading: true };
    if (book.none) return { ok: true, none: true };
    const homes = coming(book), said = { tool: '', error: '' };
    // a member with no pricing tool, or whose tool does not answer, still sees how booked the homes are
    const occ = await pms.occupancy(site, me, { syncing: '0', fresh: fresh ? '1' : '' }).catch(e => { said.error = String((e && e.message) || ''); log('[pricing] the pricing tool was not read for member ' + me.id + ': ' + said.error.slice(0, 160)); return null; });
    const met = new Set(), rows = [];
    for (const x of (occ && occ.rows) || []) {
      const at = x.listing && x.listing.handle; if (!at) continue;
      const mine = homes.filter(h => (h.h === at || h.ph === at) && !met.has(h.h)); if (!mine.length) continue;
      for (const h of mine) met.add(h.h);
      const n30 = mine.reduce((s, h) => s + h.n30, 0), n7 = mine.reduce((s, h) => s + h.n7, 0), one = mine[0].h === at ? mine[0] : null;
      const r = { h: at, t: one ? one.t : mine[0].parent || x.listing.title || x.name, parent: one ? one.parent : '', homes: mine.length, booked30: pct(n30, mine.length * 30), booked7: pct(n7, mine.length * 7), free: mine.length * 30 - n30, market: x.market, market7: x.market7,
        base: x.base, min: x.min, max: x.max, recommended: x.recommended, cur: x.currency, last: mine.reduce((s, h) => h.last > s ? h.last : s, ''), pushedAt: x.pushedAt, syncing: x.syncing };
      rows.push({ ...r, flags: flagsOf(r, now()) });
    }
    for (const h of homes) if (!met.has(h.h)) rows.push({ h: h.h, t: h.t, parent: h.parent, homes: 1, booked30: pct(h.n30, 30), booked7: pct(h.n7, 7), free: 30 - h.n30, last: h.last, flags: occ ? ['unpriced'] : [] });
    rows.sort((a, b) => a.booked30 - b.booked30 || (b.market || 0) - (a.market || 0) || a.t.localeCompare(b.t, undefined, { numeric: true }));
    const n = homes.length, priced = rows.filter(r => Number.isFinite(r.market)), over = priced.reduce((s, r) => s + r.homes, 0);
    return { ok: true, rows, homes: n, booked30: pct(homes.reduce((s, h) => s + h.n30, 0), n * 30), booked7: pct(homes.reduce((s, h) => s + h.n7, 0), n * 7), free: homes.reduce((s, h) => s + 30 - h.n30, 0),
      market: over ? Math.round(priced.reduce((s, r) => s + r.market * r.homes, 0) / over) : null, look: rows.filter(r => r.flags.length).length, error: said.error || undefined, at: occ ? (occ.connections || []).map(c => c.at).filter(Boolean).sort()[0] || null : null };
  }
  async function count(me) { const book = await portfolio.stayBook(me, 2500); if (!book || book.none) return null; const homes = coming(book); return pct(homes.reduce((s, h) => s + h.n30, 0), homes.length * 30); }
  return { page, count };
};
Object.assign(module.exports, { flagsOf, FAR });
