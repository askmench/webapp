// App 7966593 on mench.com: Owners (@Owners): every homeowner with their homes and what a month brought in, and the month of one, stay by stay. A tab of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An owner is one a PMS names on a listing (@HomeOwners); a unit that names none has its multi-unit's. The month is added up as in Monthly Report (apps/7966592.js), by the same functions, so the two say the same.
   It says what guests paid before taxes. What an owner is paid of it is said by nobody here: a PMS brings no agreement in. */
const P = require('./7930787.pace'), B = require('./5733853.billing'), R = require('./7966592'), { titles } = require('../listorder'), READS = 'MayReadEarnings';      // (whoever was given it opens this page too, as Monthly Report: rights.js)
const low = v => String(v || '').replace(/^@/, '').toLowerCase(), cents = v => Math.round(v * 100) / 100, blank = () => ({ stays: 0, nights: 0, open: 0, goal: 0, short: 0, left: 0, slept: 0, income: {}, clean: {}, tax: {}, rate: {} });

module.exports = ({ reports }) => {
  // GET /api/owners?month=2026-12: all of them; and ?owner=<handle>: one, with every stay of the month
  async function page(me, { month = '', owner = '' } = {}) {
    const { not, today, homes, worth } = await reports.read(me, undefined, READS); if (not) return not;
    const ym = reports.monthAt(month, today), usd = r => ({ ...r, usd: R.dollars(r.income, worth) }), head = x => { const used = Object.keys(x.now.get('*').income);
      return { ok: true, ready: true, may: true, ym: x.ym, prev: x.prev, next: x.next, over: x.over, total: usd(x.now.get('*')), was: usd(x.was.get('*') || blank()), mixed: used.some(c => c !== 'USD') || undefined, rated: used.map(c => (worth.get(c) || {}).day).filter(Boolean).sort().pop() || '', lacks: used.filter(c => R.dollars({ [c]: 1 }, worth) === null) }; };
    if (owner) {
      const mine = homes.filter(h => h.owners.some(o => low(o.h) === low(owner))); if (!mine.length) return { ok: true, ready: true, may: true, gone: true };
      const x = R.beside(mine, ym, today), from = P.dayNo(ym + '-01'), to = P.dayNo(B.addMonth(ym, 1) + '-01');
      const lines = mine.flatMap(h => h.stays.filter(s => !s.c && !s.own).map(s => ({ h, s, k: Math.min(s.z, to) - Math.max(s.a, from) }))).filter(x => x.k > 0).sort((a, b) => a.s.a - b.s.a || titles(a.h.l.t, b.h.l.t))
        .map(({ h, s, k }) => { const all = s.z - s.a, part = v => cents(v * k / all); return { h: s.h, guest: s.of.guest || s.of.code, ch: s.ch, in: P.dayOf(s.a), out: P.dayOf(s.z), nights: k, of: all, home: { h: h.l.h, t: h.l.t }, cur: s.cur, income: part(s.of.gross), clean: part(s.of.clean), tax: part(s.of.tax) }; });
      return { ...head(x), owner: mine.flatMap(h => h.owners).find(o => low(o.h) === low(owner)), homes: mine.filter(h => !h.l.multi).map(h => ({ h: h.l.h, t: h.l.t, inactive: h.l.inactive })), lines };
    }
    const x = R.beside(homes, ym, today, h => R.ownerOf(h).key), by = new Map();
    for (const h of homes) { const o = R.ownerOf(h), had = by.get(o.key) || { ...o, homes: 0 }; by.set(o.key, had); if (!h.l.multi && !h.l.inactive) had.homes++; }
    const rows = [...by.values()].filter(o => o.key && (o.homes || x.now.has(o.key))).map(o => ({ ...o, ...usd(x.now.get(o.key) || blank()), was: usd(x.was.get(o.key) || blank()) })), sum = r => r.usd ?? Object.values(r.income).reduce((t, v) => t + v, 0);
    return { ...head(x), rows: rows.sort((a, b) => sum(b) - sum(a) || titles(a.name, b.name)), without: by.has('') ? by.get('').homes : 0 };
  }
  // the number beside it: how many owners have a home here that is let
  async function count(me) { const { not, homes } = me && !me.viaKey ? await reports.read(me, 2500, READS) : { not: true }; return not ? null : new Set(homes.filter(h => !h.l.inactive).flatMap(h => h.owners.map(o => low(o.h)))).size || null; }
  return { page, count };
};
