// How the homes are doing, in numbers, month by month: what Reports, Owners and Finance show.
/* (Shervin, 18 December 2026, 6:07 am: "navigate the entire core intelligence of their business"; 22 December 2026, 1:18 pm:
   "Build the 18 December menu as it is".) What Mench is: https://mench.com/about

   One reading (portfolio.js stayBook) and one arithmetic for the three, so that no two pages say different numbers. It is the
   arithmetic of Genie Billing (apps/5733853.billing.js):
     a stay's income    what the guest paid before taxes: the nights, the cleaning and the fees
     its month          each night counts in the month it falls in: 28 November to 3 December is three nights of November's
     occupancy          the nights booked out of the nights there were. A home counts from the month its PMS listing was made to
                        the month it was switched off, or of its last stay. Nights its owner or the team kept free count as empty:
                        a PMS brings in bookings, not blocks
     an average night   the income of a month's nights by their number
     last year          the same month a year before. A month not over yet is set beside what was on the books at the same point
                        last year (stays booked by then), so that half a month is never compared with a whole one
   Each currency is added up on its own: nothing is converted. */
'use strict';
const B = require('./apps/5733853.billing');
const C = require('./checkout');

const VIEWS = ['homes', 'channels', 'owners', 'months'];
const isMonth = v => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v || ''));
const YEAR = -12;
const round = o => Object.fromEntries(Object.entries(o).map(([c, v]) => [c, Math.round(v * 100) / 100]).filter(x => x[1]));
const blank = () => ({ stays: 0, nights: 0, avail: 0, income: {}, rate: {}, tax: {}, clean: {} });
const put = (o, c, v) => { if (v) o[c] = (o[c] || 0) + v; };
const ownerOf = h => h && h.owners.length ? { key: h.owners.map(x => x.h).sort().join(' '), name: h.owners.map(x => x.name).join(', '), h: h.owners.length === 1 ? h.owners[0].h : '' } : { key: '', name: '', h: '' };

/* A month added up: Map(key → row), '*' being the whole. `keyOf(home, stay)` says which row a home's nights and a stay go to.
   `by`: only the stays booked by that day. */
function tally(book, ym, keyOf = () => '', by = '') {
  const homes = new Map(book.homes.map(h => [h.id, h])), rows = new Map([['*', blank()]]), first = ym + '-01', end = B.addMonth(ym, 1) + '-01', last = new Map();
  const both = k => { if (!rows.has(k)) rows.set(k, blank()); return [rows.get('*'), rows.get(k)]; };
  for (const s of book.stays) {
    if (s.out > (last.get(s.at) || '')) last.set(s.at, s.out);
    const n = B.nights(s.in, s.out, ym);
    if (!n.inMonth || (by && (s.booked || s.in) > by)) continue;
    const part = n.inMonth / n.all, c = s.cur || '?';
    for (const r of both(keyOf(homes.get(s.at), s))) { r.stays++; r.nights += n.inMonth; put(r.income, c, s.gross * part); put(r.rate, c, n.inMonth); put(r.tax, c, s.tax * part); put(r.clean, c, s.clean * part); }
  }
  const days = B.daysIn(ym);
  for (const h of book.homes) if (!h.multi && (!h.made || h.made < end) && (h.on || (last.get(h.id) || '') > first)) for (const r of both(keyOf(h, null))) r.avail += days;
  // (an average night is by currency too: until here `rate` held how many nights were paid in each)
  for (const r of rows.values()) { r.rate = round(Object.fromEntries(Object.entries(r.rate).map(([c, k]) => [c, (r.income[c] || 0) / k]))); for (const k of ['income', 'tax', 'clean']) r[k] = round(r[k]); }
  return rows;
}
// what a row is worth beside the others: its income in the currency that brings in most, then the rest
const worth = (r, main) => (r.income[main] || 0) * 1e3 + Object.values(r.income).reduce((a, v) => a + v, 0) + r.nights / 1e3;
const mainOf = income => (Object.entries(income).sort((a, b) => b[1] - a[1])[0] || [''])[0];
// up or down on last year, in percent, in the currency that brings in most; null where there is nothing to set it beside
const change = (now, was) => { const c = mainOf(now.income) || mainOf(was.income), a = now.income[c] || 0, b = was.income[c] || 0; return b > 0 ? Math.round((a / b - 1) * 100) : null; };

module.exports = ({ portfolio, payroll = null, billing = null, now = Date.now }) => {
  const at = ym => { const today = C.todayIn(now()), cur = today.slice(0, 7); ym = isMonth(ym) ? ym : cur; const over = ym < cur; return { today, cur, ym, over, by: over ? '' : C.addDays(today, -365) }; };
  const read = async (me, wait) => { const book = await portfolio.stayBook(me, wait); return book ? (book.none ? { ok: true, none: true } : book) : { ok: true, loading: true }; };
  // the month asked for, set beside the same one a year before
  const pair = (book, t, keyOf) => [tally(book, t.ym, keyOf), tally(book, B.addMonth(t.ym, YEAR), keyOf, t.by)];
  const head = (t, now$, was) => ({ ok: true, ym: t.ym, prev: B.addMonth(t.ym, -1), next: B.addMonth(t.ym, 1), today: t.today, over: t.over, total: now$.get('*'), was: was.get('*') });

  // GET /api/hostreports?ym=2026-12&view=homes|channels|owners|months
  const KEY = { homes: h => String(h.id), channels: (h, s) => s ? s.ch || '?' : '', owners: h => ownerOf(h).key, months: () => '' };
  async function reports(me, { ym, view } = {}) {
    if (!me) return { signin: true };
    const book = await read(me); if (book.ok) return book;
    const t = at(ym), v = VIEWS.includes(view) ? view : VIEWS[0], [is, was] = pair(book, t, KEY[v]), main = mainOf(is.get('*').income);
    const homes = new Map(book.homes.map(h => [String(h.id), h])), owners = new Map(book.homes.map(h => [ownerOf(h).key, ownerOf(h)]));
    const said = { homes: k => ({ h: homes.get(k).h, name: homes.get(k).t, sub: homes.get(k).parent }), channels: k => ({ name: k }), owners: k => ({ h: owners.get(k).h, name: owners.get(k).name }) }[v];
    const rows = v === 'months' ? Array.from({ length: 12 }, (_, i) => B.addMonth(t.ym, -i)).map(m => ({ key: m, ...tally(book, m).get('*'), was: tally(book, B.addMonth(m, YEAR), undefined, at(m).by).get('*') }))
      : [...is].filter(([k, r]) => k !== '*' && (v !== 'channels' || r.nights)).map(([k, r]) => ({ key: k, ...said(k), ...r, was: was.get(k) || blank() }))
        .sort((a, b) => worth(b, main) - worth(a, main) || String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
    return { ...head(t, is, was), view: v, rows };
  }
  // the number beside Reports in the menu: this month's income beside the same point of last year, in percent
  async function reportsCount(me) { const book = await read(me, 2500); if (book.ok) return null; const [a, b] = pair(book, at(''), () => ''); return change(a.get('*'), b.get('*')); }

  // GET /api/owners?ym=&owner=<handle>: every owner with their homes and the month; or one owner's month, stay by stay
  async function owners(me, { ym, owner } = {}) {
    if (!me) return { signin: true };
    const book = await read(me); if (book.ok) return book;
    const t = at(ym), want = String(owner || '').replace(/^@/, '').toLowerCase();
    if (want) {
      const mine = book.homes.filter(h => h.owners.some(x => x.h.toLowerCase() === want)), of = new Map(mine.map(h => [h.id, h])); if (!mine.length) return { ok: false, gone: true };
      const own = { homes: mine, stays: book.stays.filter(s => of.has(s.at)) }, [is, was] = pair(own, t, () => ''), who = mine[0].owners.find(x => x.h.toLowerCase() === want);
      const lines = own.stays.map(s => ({ s, n: B.nights(s.in, s.out, t.ym) })).filter(x => x.n.inMonth).sort((a, b) => a.s.in.localeCompare(b.s.in) || a.s.h.localeCompare(b.s.h)).map(({ s, n }) => { const part = n.inMonth / n.all, r2 = x => Math.round(x * part * 100) / 100;
        return { h: s.h, guest: s.guest || s.code, ch: s.ch, in: s.in, out: s.out, nights: n.inMonth, of: n.all, home: { h: of.get(s.at).h, t: of.get(s.at).t }, cur: s.cur, income: r2(s.gross), clean: r2(s.clean), tax: r2(s.tax) }; });
      return { ...head(t, is, was), owner: who, homes: mine.filter(h => h.on && !h.multi).map(h => ({ h: h.h, t: h.t, parent: h.parent })), lines };
    }
    const keyOf = h => ownerOf(h).key, [is, was] = pair(book, t, keyOf), main = mainOf(is.get('*').income), by = new Map();
    for (const h of book.homes) { const o = ownerOf(h); if (!by.has(o.key)) by.set(o.key, { ...o, all: h.owners, homes: 0 }); if (h.on && !h.multi) by.get(o.key).homes++; }
    const rows = [...by.values()].filter(o => o.key && (o.homes || is.has(o.key))).map(o => ({ key: o.key, name: o.name, owners: o.all, homes: o.homes, ...(is.get(o.key) || blank()), was: was.get(o.key) || blank() })).sort((a, b) => worth(b, main) - worth(a, main) || a.name.localeCompare(b.name));
    return { ...head(t, is, was), rows, without: by.has('') ? by.get('').homes : 0 };
  }
  async function ownersCount(me) { const book = await read(me, 2500); return book.ok ? null : new Set(book.homes.filter(h => h.on).flatMap(h => h.owners.map(o => o.h))).size; }

  // what the payroll of the team the member runs comes to for the periods that end in a month: { team, periods, totals }
  async function paid(me, ym) {
    if (!payroll) return null;
    const next = B.addMonth(ym, 1) + '-01', totals = {}; let r = await payroll.page(me, { start: ym + '-01' }), periods = 0; const team = r && r.project;
    for (let i = 0; i < 6 && r && r.period && r.settings && r.period.start < next; i++) {
      if (r.period.end.slice(0, 7) === ym) { periods++; for (const [c, v] of Object.entries(r.totals || {})) put(totals, c, v); }
      r = r.period.after && r.period.after < next ? await payroll.page(me, { start: r.period.after }) : null;
    }
    return team ? { team: { h: team.handle, name: team.name }, periods, totals: round(totals) } : null;
  }
  // GET /api/hostfinance?ym=: what came in and what goes out in a month, each currency on its own
  async function finance(me, { ym } = {}) {
    if (!me) return { signin: true };
    const book = await read(me); if (book.ok) return book;
    const t = at(ym), [is, was] = pair(book, t, (h, s) => s ? s.ch || '?' : ''), all = is.get('*'), main = mainOf(all.income);
    const channels = [...is].filter(([k, r]) => k !== '*' && r.nights).map(([k, r]) => ({ name: k, ...r, was: was.get(k) || blank() })).sort((a, b) => worth(b, main) - worth(a, main));
    const [pay, genie] = await Promise.all([paid(me, t.ym).catch(() => null), billing ? billing.would({}, me, { from: t.ym, to: t.ym }).catch(() => null) : null]);
    return { ...head(t, is, was), channels, payroll: pay, genie: genie && genie.totals ? { rate: genie.rate, fee: Object.fromEntries(Object.entries(genie.totals).map(([c, x]) => [c, x.fee])) } : null };
  }
  return { reports, reportsCount, owners, ownersCount, finance };
};
Object.assign(module.exports, { tally, change, VIEWS });
