// App 7930776 on mench.com: Financials (@Financials): what the reservations ahead bring in, added up for Payout Monitor (apps/7930782.board.js), an AI model and the left menu. What Mench is, in full: https://mench.com/about
'use strict';
/* The reservations are the ones Reservations counts beside its name in the left menu, by the same rule (aheadNow, apps/3900176.js): confirmed, of a listing Genie is on for, with a guest who is staying
   now or still to arrive. Of each there are four amounts, in the currency it was booked in, as its PMS says them: what the whole stay comes to with its taxes (the total Reservations shows), what its
   homeowner gets of it, its cleaning fee and its taxes.

   They are added up in each currency by itself, then all of them in US dollars at the average rate of the day (apps/7970176.js), by currency and by channel. That sum is an estimate, and says so: it is the
   number beside Financials in the left menu.

   Who: whoever may change the settings of a listing, as in the other tabs (settable, apps/3900176.js): whoever made the connection that brings it in, and whoever runs a space it is shared with. */
const { inDollars, USD } = require('./7970176');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const PARTS = ['total', 'owner', 'cleaning', 'taxes'], HOW = require('../numbers')({ rows: 'ReservationsOnAPage' });
const low = s => String(s ?? '').trim().toLowerCase(), cents = v => (v === null || v === undefined ? null : Math.round(v * 100)), none = () => ({ total: 0, owner: 0, cleaning: 0, taxes: 0 });
const add = (to, of) => { for (const k of PARTS) to[k] += of[k] || 0; return to; };

/* These reservations added up, their amounts in cents: { n, now: how many are staying now, sum, currencies, channels, lacks }. A `sum` is in cents of a US dollar, `own` in those of the currency
   itself. A currency nobody has a rate for (`lacks`) is in no sum but its own. What brings in most stands first */
function tally(stays, worth) {
  const group = (of, start) => { const by = new Map(); for (const s of stays) { const k = of(s), x = by.get(k) || by.set(k, start(k)).get(k); x.n++; add(x.own.get(s.cur) || x.own.set(s.cur, none()).get(s.cur), s); } return [...by.values()]; };
  const inUSD = own => { const sum = none(); for (const [code, x] of own) for (const k of PARTS) sum[k] += inDollars(x[k], worth.get(code)) || 0; return sum; };
  const first = (a, b) => b.sum.total - a.sum.total || b.n - a.n || String(a.name).localeCompare(String(b.name));
  const currencies = group(s => s.cur, code => { const c = worth.get(code); return { code, name: c ? c.name : code, h: c ? c.handle : '', cover: c ? c.cover : '', worth: (c && c.worth) || 0, day: (c && c.day) || '', n: 0, own: new Map() }; }).map(x => ({ ...x, sum: inUSD(x.own), own: x.own.get(x.code) })).sort(first);
  const channels = group(s => s.ch, name => ({ name, n: 0, own: new Map() })).map(x => ({ ...x, sum: inUSD(x.own), own: [...x.own].map(([code, y]) => ({ code, total: y.total })).sort((a, b) => b.total - a.total) })).sort(first);
  return { n: stays.length, now: stays.filter(s => s.now).length, sum: currencies.reduce((t, x) => add(t, x.sum), none()), currencies, channels, lacks: currencies.filter(x => !x.worth).map(x => x.code) };
}

module.exports = ({ pub, portfolio, rates }) => {
  // every reservation ahead that this member may see the money of, and what each currency is worth: null while the reservations are still being read
  async function read(me, day, wait) {
    const got = await portfolio.ahead(me, { day, wait, action: 'MayReadEarnings' }); if (!got || !got.any) return got && { any: false, none: got.none };
    const stays = got.stays.map(({ total, owner, cleaning, taxes, ...s }) => ({ ...s, now: s.in <= got.today, total: cents(total), owner: cents(owner), cleaning: cents(cleaning), taxes: cents(taxes) }));
    return { any: true, today: got.today, stays, worth: await rates.of([...new Set(stays.map(s => s.cur))]) };
  }
  const row = s => ({ h: s.h, code: s.code, guest: s.guest, in: s.in, out: s.out, nights: s.nights, now: s.now || undefined, ch: s.ch, cur: s.cur, listing: s.listing, total: s.total, owner: s.owner, cleaning: s.cleaning, taxes: s.taxes });

  /* GET /api/financials: how it all adds up, and the reservations, the soonest check-in first, so many at a time (`skip`). ?channel=, ?currency= and ?q= narrow the list and nothing over it; `found` says how
     many fit, with what they come to in each currency. `day`: what day it is for whoever asks, as the left menu counts by */
  async function page(me, f = {}) {
    if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const all = await read(me, f.day); if (!all) return { ok: true, ready: true, loading: true };
    if (!all.any) return { ok: true, ready: true, none: all.none, may: false, rows: [] };
    const ch = low(f.channel), cur = low(f.currency), want = low(f.q).split(/\s+/).filter(Boolean), skip = Math.max(0, Number(f.skip) || 0);
    const fits = s => (!ch || low(s.ch) === ch) && (!cur || low(s.cur) === cur) && (!want.length || (t => want.every(w => t.includes(w)))(low([s.guest, s.code, s.listing && s.listing.t, s.listing && s.listing.parent, s.ch].join(' '))));
    const list = all.stays.filter(fits).sort((a, b) => a.in.localeCompare(b.in) || a.out.localeCompare(b.out) || a.id - b.id), t = tally(all.stays, all.worth);
    return { ok: true, ready: true, may: true, today: all.today, ...t, found: list.length === all.stays.length ? undefined : { n: list.length, own: tally(list, all.worth).currencies.map(x => ({ code: x.code, total: x.own.total })) },
      rows: list.slice(skip, skip + HOW.rows).map(row), more: list.length > skip + HOW.rows || undefined };
  }
  // The number beside Financials: what all of them come to, in whole US dollars. null while they are being read, or while a currency Mench lists has no rate yet
  async function value(me, { day } = {}) {
    if (me.viaKey) return 0; const all = await read(me, day, 3000); if (!all) return null; if (!all.any) return 0;
    const t = tally(all.stays, all.worth); return t.lacks.some(c => all.worth.has(c)) ? null : Math.max(0, Math.round(t.sum.total / 100));
  }
  return { page, value };
};
Object.assign(module.exports, { tally, USD });
