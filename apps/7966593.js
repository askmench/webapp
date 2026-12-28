// App 7966593 on mench.com: Owners (@Owners): every homeowner with their homes and what a month brought in, and the month of one, stay by stay. A tab of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An owner is one a PMS names on a listing (@HomeOwners); a unit that names none has its multi-unit's. The month is added up as in Reports (apps/7966592.js), by the same function, so the two say the same.
   It says what guests paid before taxes. What an owner is paid of it is said by nobody here: a PMS brings no agreement in. */
const P = require('./7930787.pace'), B = require('./5733853.billing'), R = require('./7966592'), { titles } = require('../ledgerorder');
const low = v => String(v || '').replace(/^@/, '').toLowerCase(), cents = v => Math.round(v * 100) / 100;

module.exports = ({ reports }) => {
  // GET /api/owners?month=2026-12: all of them; and ?owner=<handle>: one, with every stay of the month
  async function page(me, { month = '', owner = '' } = {}) {
    const { not, today, homes } = await reports.read(me); if (not) return not;
    const ym = reports.monthAt(month, today), whose = h => h.owners.some(o => low(o.h) === low(owner));
    if (owner) {
      const mine = homes.filter(whose); if (!mine.length) return { ok: true, ready: true, may: true, gone: true };
      const x = R.beside(mine, ym, today), from = P.dayNo(ym + '-01'), to = P.dayNo(B.addMonth(ym, 1) + '-01');
      const lines = mine.flatMap(h => h.stays.filter(s => !s.c && !s.own).map(s => ({ h, s, k: Math.min(s.z, to) - Math.max(s.a, from) }))).filter(x => x.k > 0).sort((a, b) => a.s.a - b.s.a || titles(a.h.l.t, b.h.l.t))
        .map(({ h, s, k }) => { const all = s.z - s.a, part = v => cents(v * k / all); return { h: s.h, guest: s.of.guest || s.of.code, ch: s.ch, in: P.dayOf(s.a), out: P.dayOf(s.z), nights: k, of: all, home: { h: h.l.h, t: h.l.t }, cur: s.cur, income: part(s.of.gross), clean: part(s.of.clean), tax: part(s.of.tax) }; });
      return { ...reports.head(x), owner: mine.flatMap(h => h.owners).find(o => low(o.h) === low(owner)), homes: mine.filter(h => !h.l.multi).map(h => ({ h: h.l.h, t: h.l.t, inactive: h.l.inactive })), lines };
    }
    const x = R.beside(homes, ym, today, h => R.ownerOf(h).key), main = R.mainOf(x.now.get('*').income), by = new Map();
    for (const h of homes) { const o = R.ownerOf(h), had = by.get(o.key) || { ...o, homes: 0 }; by.set(o.key, had); if (!h.l.multi && !h.l.inactive) had.homes++; }
    const rows = [...by.values()].filter(o => o.key && (o.homes || x.now.has(o.key))).map(o => ({ ...o, ...(x.now.get(o.key) || R.blank()), was: x.was.get(o.key) || R.blank() })).sort((a, b) => R.worth(b, main) - R.worth(a, main) || titles(a.name, b.name));
    return { ...reports.head(x), rows, without: by.has('') ? by.get('').homes : 0 };
  }
  // the number beside it: how many owners have a home here that is let
  async function count(me) { const { not, homes } = await reports.read(me, 2500); return not ? null : new Set(homes.filter(h => !h.l.inactive).flatMap(h => h.owners.map(o => low(o.h)))).size; }
  return { page, count };
};
