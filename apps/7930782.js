// App 7930782 on mench.com: Payout Monitor (born @Reconciliation): what is still owed of the past reservations, which of them were paid out, by which transaction, and which were not. A tab of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What belongs together, and when money is due, is worked out in apps/7930782.match.js, and what is still owed in apps/7930782.board.js. Here it is read from Mench and written on it.

   The money comes from the connections that bring in @PMSTransactions: a spreadsheet at Google Drive (apps/20144.js), a bank through Plaid (apps/7930792.js), the payments guests made through Stripe
   (apps/20326.js). When it is due, and where it comes in, is said by rules, each an intent that references @PayoutRules (apps/7949897.rules.js), whose terms are the entities of @PayoutTerms. Who paid a deposit is
   said by the skill #KnowWhatABankStatementSays (apps/7930782.words.js).

   On Mench, each an Include link of the member who did it:

     a transaction -> a reservation        that money is for that stay. Its value names how it was matched, an entity of @ReconciledBy: by the reservation ID, by amount and date, together with others, in parts,
                                           by hand, or by hand with the difference accepted. One that names @ReconciledApart says the opposite: the two were taken apart, and are not matched by themselves again.
                                           No amount is on it: what is tied together is weighed as Mench has it now, so a payout that changes since shows
     @ReconcileSettled -> a reservation    settled without a transaction, with the reason as its value
     @TransactionSetAside -> a transaction it is for no reservation, with the reason
     @ReconcileSince -> a connection       from which day on the stays it brought in are reconciled. Where nobody says it, from the first day there is money on file
                                           (these three stand under @PrivateValues: no list or search shows them)

   A stay is counted once its money should have come through a source that is connected, in days that source has money for: how many of those are reconciled is the number beside the tab. Over the lists stands what is
   still owed (`overview`), which needs no source: what the PMS has on file says it where nothing came in.

   Who: whoever may change the settings of a listing, as in Arbitrage (settable, apps/3900176.js), and of a bank whoever made the connection to it or runs a space it is shared with. */
const mench = require('../interactions'), together = require('../together'), rules = require('./7949897.rules'), often = require('../often'), M = require('./7930782.match'), B = require('./7930782.board'), bank = require('./7930782.words'), MENU = require('./7930782.menus'), { dayNo, dayOf } = require('./7930787.pace');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const { INCLUDE, REMOVAL } = require('../ids');
const N = Number, low = s => String(s ?? '').toLowerCase().replace(/^[@#]/, ''), line = s => String(s ?? '').replace(/\s+/g, ' ').trim(), sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; };
const SAYS = require('../numbers')({ late: 'DaysAPayoutMayBeLate', most: 'ReservationsAddedUpAtMost', chance: 'PercentASumMayBeByChance', offers: 'TransactionsOfferedAtOnce', rows: 'ReconciliationsOnAPage', again: 'MatchesAnHour', days: 'DaysPayoutMonitorLooksBack' });
const listed = menu => Object.entries(MENU[menu]).filter(([k]) => k !== '_'), BOTH = new Set(['bank', 'stripe']);
const idsIn = s => String(s || '').toUpperCase().match(/[A-Z0-9][A-Z0-9-]{5,}/g) || [];      // what could be the ID of a reservation, in the words of a bank

module.exports = ({ q, pool, pub, pms, portfolio, rates, born, byWhom, log = () => {} }) => {
  async function ids() {
    const at = await born.idsOf(q, ['PayoutRules', 'PMSNights', 'ReconcileSettled', 'TransactionSetAside', 'ReconcileSince', ...listed('ReconciledBy').map(x => x[1]), ...listed('PayoutTerms').map(x => x[1])]), of = h => N(at[low(h)]) || 0;
    const out = { rules: of('PayoutRules'), nights: of('PMSNights'), settled: of('ReconcileSettled'), aside: of('TransactionSetAside'), since: of('ReconcileSince'), way: Object.fromEntries(listed('ReconciledBy').map(([k, h]) => [k, '@' + of(h)])), terms: listed('PayoutTerms').map(([k, h]) => [of(h), k]).filter(x => x[0]) };
    return out.rules && out.settled && out.aside && out.since && Object.values(out.way).every(v => v !== '@0') ? { ...out, ways: new Map(Object.entries(out.way).map(([k, v]) => [v, k])) } : null;
  }
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };

  // the payout rules there are, as the arithmetic reads them. `channels`: every channel, by its entity, with the key apps/3900264.bookings.js knows it by (apps/3900176.js)
  const terms = async (at, channels) => (await rules.read(q, { of: at.rules, when: new Map([[at.nights, 'nights']]), does: new Map([...at.terms, ...[...channels].map(([id, c]) => [id, 'ch ' + c.key])]), by: await byWhom() })).filter(r => !r.odd.length).map(M.ruleOf);
  /** For Today (apps/7970729.js): the keys of the channels whose guests pay the host themselves: a payout rule says that their money comes through Stripe, and none that it comes into the bank. Every other channel was paid by its guest and
      pays the host later, and of one no rule names nobody knows @param {Map<number, { key: string }>} channels */
  async function direct(channels) {
    const at = await ids(), said = at ? await terms(at, channels) : [], by = (/** @type {string} */ via) => new Set(said.filter(r => r.via.includes(via)).flatMap(r => [...r.ch])), bank = by('bank'); return new Set([...by('stripe')].filter(k => !bank.has(k)));
  }

  /* Everything this member looks after, weighed: { any, today, stays, pays, ties, apart, settled, aside, rules, sources, ways, since, own, tags }; null while it is still being read. `since`: the first day that is counted,
     `own` where a member said it. Where nobody did and nothing is connected it is the first day of this year, and that of the last one for as long as what is still owed is looked for in it (SAYS.days). `old`: the first day
     what is still owed is looked for at all, before the days the overview is of.
     A stay: { id, h, code, l (its listing), ch, name, a, z, due, fee, terms, by (the day its money should have come), is: 'done' | 'open' | 'coming' | 'before' | 'nowhere', state } */
  async function read(me, at, { wait } = {}) {
    const [got, conns] = await Promise.all([portfolio.takings(me, [at.settled, at.aside], [...at.ways.keys()], { wait }), pms.overview(me)]);
    if (!got || got.none || !got.any) return got && { none: !!got.none, any: false };
    const today = dayNo(got.today || new Date().toISOString()), from = new Map(), gives = conns.filter(c => (c.kinds.get('PMSTransactions') || 'none') !== 'none'); for (const c of got.conns) for (const id of [c.id, ...(c.kin || [])]) from.set(N(id), c);
    const said = await terms(at, got.channels);
    const by = new Map(got.listings.map(l => [l.id, l])), codes = new Map(), places = new Map(got.listings.map(l => [low(line(l.t)), l.id]));
    const stays = got.stays.map(s => { const l = by.get(s.on), a = dayNo(s.a), z = Math.max(a + 1, dayNo(s.z)), x = { ...s, l, up: l.up || 0, name: s.ch, ch: s.key, a, z, b: Math.min(dayNo(s.b), a), nights: z - a, got: 0 }; x.terms = M.termsFor(x, said, rules.holds); for (const c of idsIn(s.code)) codes.set(c, [...(codes.get(c) || []), s.id]); return x; });
    const stripe = c => !!(c && c.app && low(c.app.born) === 'stripe'), pays = got.came.map(p => {
      const c = from.get(p.from), via = stripe(c) ? 'stripe' : 'bank', who = via === 'stripe' ? null : bank.payer(p.text, p.details, p.category), of = who && got.channels.get(who.id);
      return { ...p, conn: c, via, date: p.day, day: dayNo(p.day), who: of ? of.key : '', payer: who ? who.name : '', on: places.get(low(line(p.place))) || 0, names: [...new Set([p.code, p.text, p.details].flatMap(idsIn).flatMap(x => codes.get(x) || []))] };
    });
    const pairs = new Map(); for (const t of got.ties) { const k = t.pay + ' ' + t.stay; pairs.set(k, [...(pairs.get(k) || []), { ...t, how: at.ways.get(t.value) }]); }      // (the last word on two that belong together, or do not, holds)
    const last = [...pairs.values()].map(l => l[l.length - 1]), ties = last.filter(t => t.how !== 'apart'), apart = new Set(last.filter(t => t.how === 'apart').map(t => t.pay + ' ' + t.stay)), marks = of => { const m = new Map(); for (const l of got.links) if (l.of === of) m.set(l.on, l); return m; };
    const settled = marks(at.settled), aside = marks(at.aside), stands = M.stand({ stays, pays, ties }), ways = new Set(pays.map(p => p.via));      // (a source that brought in nothing yet says nothing of what did not come)
    const first = Object.fromEntries([...ways].map(v => [v, Math.min(...pays.filter(p => p.via === v).map(p => p.day))])), since = await sinceOf(at, [...new Set([...got.keepers.values()].flat())]), year = dayNo(dayOf(today - SAYS.days).slice(0, 4) + '-01-01');
    for (const s of stays) {
      const own = ways.size ? s.terms.filter(t => ways.has(t.via)) : s.terms, st = stands.stays.get(s.id); s.state = st || null; s.by = own.length ? Math.max(...own.map(t => t.to)) : null; s.sent = own.length ? Math.min(...own.map(t => t.sent)) : s.a;
      const covered = ways.size ? own.every(t => t.sent >= first[t.via]) : s.a >= (since || year); s.counts = s.by !== null && s.by <= today && covered && (!since || s.a >= since);
      s.is = settled.has(s.id) || (st && st.state === 'done') ? 'done' : s.by === null ? 'nowhere' : s.by > today ? 'coming' : s.counts ? 'open' : 'before';
    }
    for (const p of pays) { const st = stands.pays.get(p.id); p.state = aside.has(p.id) ? 'aside' : st ? st.state : 'open'; p.over = st ? st.over : 0; p.stays = st ? st.stays : []; }
    return { any: true, today, stays, pays, ties, pairs, apart, settled, aside, rules: said, sources: gives, ways, since: since || (ways.size ? 0 : year), own: since, old: since || Math.min(year, ...Object.values(first)), tags: got.tags, first, conns: got.keepers, S: new Map(stays.map(s => [s.id, s])), P: new Map(pays.map(p => [p.id, p])) };
  }
  // from which day on the stays these connections brought in are reconciled: the newest anybody said, 0 where nobody did
  async function sinceOf(at, conns) { const [r] = conns.length ? await mench.links(q, { entity_in: at.since, entity_out: conns, entity_type: INCLUDE, alone: true }, 'value', 'id + 0 DESC', 1) : []; return r && /^\d{4}-\d{2}-\d{2}$/.test(r.value || '') ? dayNo(r.value) : 0; }
  // what fits now and is not on Mench yet
  const fits = all => M.match({ stays: all.stays.filter(s => !all.settled.has(s.id)).map(s => ({ ...s, got: !s.state ? 0 : s.state.state === 'done' || s.state.with.length ? s.due : s.state.came })), pays: all.pays.filter(p => p.state !== 'aside'), apart: all.apart, known: known(all), most: SAYS.most, chance: SAYS.chance });
  const known = all => all.ties.map(t => ({ pay: all.P.get(t.pay), stay: all.S.get(t.stay) })).filter(t => t.pay && t.stay);

  /* ---------- the page ---------- */
  const stayRow = (all, s) => { const st = s.state, mark = all.settled.get(s.id), its = st ? st.pays.map(id => all.P.get(id)) : [];
    return { h: s.h, code: s.code, t: s.l.t, ch: s.name, a: dayOf(s.a), z: dayOf(s.z), cents: s.due, least: (v => (v < s.due ? Math.floor(v) : undefined))(M.leastOf(s)), cur: s.cur, by: s.by === null ? '' : dayOf(s.by), late: s.is === 'open' ? all.today - s.by : undefined, is: s.is, part: st && st.state === 'part' ? { came: st.came, due: st.due, n: st.with.length } : undefined, pms: s.paid - s.back >= s.due ? 'paid' : s.paid - s.back > 0 ? 'part' : 'none', off: s.off,
      how: mark ? '' : st && st.state === 'done' ? (all.ties.filter(t => t.stay === s.id).pop() || {}).how : undefined, note: mark ? String(mark.value || '') : undefined, paid: its.length ? { day: its.map(p => p.date).sort().pop(), n: its.length, cents: st.came, with: st.with.length, less: st.off } : undefined }; };
  const payRow = (all, p) => ({ h: p.h, day: p.date, cents: p.cents, cur: p.cur, text: p.text || p.details, acct: p.acct, category: p.category, tags: p.tags, code: p.code, place: p.place, who: p.payer, via: p.via, is: p.state, over: p.over || undefined, note: all.aside.has(p.id) ? String(all.aside.get(p.id).value || '') : undefined,
    stays: p.stays.map(id => all.S.get(id)).filter(Boolean).map(s => ({ h: s.h, code: s.code, t: s.l.t })) });
  const money = list => { const by = new Map(); for (const [cur, cents] of list) by.set(cur, (by.get(cur) || 0) + cents); return [...by].map(([cur, cents]) => ({ cur, cents })).sort((a, b) => b.cents - a.cents); };
  const words = s => low(s).split(/\s+/).filter(Boolean);
  const finds = (has, s) => !has.length || (h => has.every(w => h.includes(w)))(low([s.code, s.l.t, s.name, (s.due / 100).toFixed(2)].join(' ')));
  // what a page was asked to show: the listings Genie is on for unless it says otherwise, one channel, one month its money was due in, some words
  const asked = (all, f) => { const has = words(f.q), genie = f.genie ?? 'on'; return s => (!genie || (genie === 'on') === !s.l.off) && (!f.pms || (f.pms === 'active') === !s.l.inactive) && (!f.month || (s.by !== null && dayOf(s.by).slice(0, 7) === f.month)) && finds(has, s); };
  const ORDER = { oldest: (a, b) => (a.by ?? a.a) - (b.by ?? b.a) || a.id - b.id, newest: (a, b) => (b.by ?? b.a) - (a.by ?? a.a) || b.id - a.id, largest: (a, b) => b.due - a.due || a.id - b.id };

  // the connectors money can be read from, as Mench says each: [{ born, h, name, cover, about, own: how many of these connections are the member's }]
  async function connectors(all) {
    const list = pms.bringing('PMSTransactions'), at = await born.idsOf(q, list), rows = await mench.entities(q, { id: Object.values(at) }, 'id, handle, name, cover, bio');
    return list.map(b => ({ b, u: rows.find(r => N(r.id) === N(at[low(b)])) })).filter(x => x.u).map(({ b, u }) => ({ born: low(b), h: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.bio || '').split('\n')[0], n: all.sources.filter(c => c.adapter && low(c.adapter.born) === low(b)).length })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /* What is still owed of the stays of some days, by the day each began (overview, apps/7930782.board.js), of the listings Genie is on for: `days` back from today, or 'all' of them, or `from` one day `to` another; of the
     listings with one `tag`, a unit having those of its building too, and `by` one channel. Sums in several currencies are added up at the average market rate (apps/7970176.js) */
  async function overview(all, f) {
    const stays = all.stays.filter(s => !s.l.off), day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') && dayNo(v)) || 0, from = day(f.from), days = f.days === 'all' ? 'all' : Math.min(9999, Math.round(N(f.days))) || SAYS.days, by = await rates.of([...new Set(stays.map(s => s.cur))]);
    const seen = B.overview(stays, { today: all.today, days, from, to: from && day(f.to), since: all.own, old: all.old, tag: line(f.tag), by: line(f.by), tagsOf: s => [...(all.tags.get(s.on) || []), ...(all.tags.get(s.up) || [])], worth: c => (by.get(c) || {}).worth || 0, most: SAYS.rows });
    const { before, ...board } = seen.board, dates = x => ({ from: dayOf(x.from), to: dayOf(x.to) }); return { ...seen, board: { ...board, ...dates(board), before: { ...before, ...dates(before) }, days: from ? '' : String(days) } };
  }

  /* GET /api/reconciliation: how it all stands, and the rows of one view, so many at a time (`skip`). ?board=1: with what is still owed over it. ?owed=late: in place of the view, the stays something is owed of, all of
     them or some (some, apps/7930782.board.js). ?only=near: what fits but for a fee */
  async function page(me, f = {}) {
    signedIn(me); const at = await ids(); if (!at) return { ok: true, ready: false };
    const all = await read(me, at); if (!all) return { ok: true, ready: true, loading: true };
    if (!all.any) return { ok: true, ready: true, none: all.none, may: false, rows: [] };
    if (f.only === 'near') return { ok: true, near: fits(all).near.sort((a, b) => b.pay.day - a.pay.day || b.pay.id - a.pay.id).map(x => ({ pay: payRow(all, x.pay), stays: x.stays.map(s => stayRow(all, all.S.get(s.id))), off: Math.round(x.off * 10) / 10 })) };
    const view = MENU.ReconcileViews[f.view] ? f.view : 'open', fit = asked(all, f), its = all.stays.filter(fit), mine = its.filter(s => s.counts), ch = low(f.channel), there = s => !ch || low(s.name) === ch, skip = Math.max(0, N(f.skip) || 0);
    const counted = mine.filter(there), done = counted.filter(s => s.is === 'done'), coming = its.filter(s => s.is === 'coming' && there(s)), nowhere = its.filter(s => s.is === 'nowhere' && s.z <= all.today && there(s) && s.a >= (all.since || Math.min(...Object.values(all.first), all.today))), chs = new Map();
    for (const s of mine) { const x = chs.get(s.name) || chs.set(s.name, { name: s.name, n: 0, done: 0 }).get(s.name); x.n++; if (s.is === 'done') x.done++; }
    const seen = f.board || f.owed ? await overview(all, f) : null, months = [...new Set(all.stays.filter(s => s.counts).map(s => dayOf(s.by).slice(0, 7)))].sort().reverse(), out = { ok: true, ready: true, may: true, today: dayOf(all.today), board: f.board ? seen.board : undefined, view, since: all.since ? dayOf(all.since) : '', first: all.ways.size && isFinite(Math.min(...Object.values(all.first))) ? dayOf(Math.min(...Object.values(all.first))) : '',
      sources: all.sources.map(c => sourceOf(all, c)), connect: await connectors(all), ways: [...all.ways], months, channels: [...chs.values()].sort((a, b) => b.n - a.n),
      sum: { n: counted.length, done: done.length, all: its.filter(s => s.is === 'done' && there(s)).length, due: money(counted.map(s => [s.cur, s.due])), got: money(done.map(s => [s.cur, s.due])), coming: { n: coming.length, due: money(coming.map(s => [s.cur, s.due])) }, nowhere: { n: nowhere.length, ways: [...new Set(nowhere.flatMap(s => s.terms.map(t => t.via)))] }, pms: { paid: counted.filter(s => s.is !== 'done' && s.paid - s.back >= s.due).length, not: counted.filter(s => s.is !== 'done' && s.paid - s.back < s.due).length } } };
    if (view === 'accounts') return { ...out, says: bank.said(), rules: all.rules.map(r => ({ h: r.h, title: r.title, about: r.about })), total: 0, rows: [] };
    if (view === 'transactions') {
      const has = words(f.q), list = all.pays.filter(p => (!f.state || p.state === f.state) && (!ch || low(p.payer) === ch) && (!f.month || p.date.slice(0, 7) === f.month) && (!has.length || (h => has.every(w => h.includes(w)))(low([p.text, p.details, p.acct, p.category, p.tags, p.code, p.place, (p.cents / 100).toFixed(2)].join(' '))))).sort((a, b) => f.order === 'largest' ? b.cents - a.cents : f.order === 'oldest' ? a.day - b.day || a.id - b.id : b.day - a.day || b.id - a.id);
      return { ...out, months: [...new Set(all.pays.map(p => p.date.slice(0, 7)))].sort().reverse(), channels: undefined, payers: [...new Set(all.pays.map(p => p.payer).filter(Boolean))].sort(), states: Object.fromEntries(listed('TransactionStates').map(([k]) => [k, all.pays.filter(p => p.state === k).length])), total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(p => payRow(all, p)), more: list.length > skip + SAYS.rows || undefined };
    }
    if (f.owed) { const has = words(f.q), list = B.some(seen, f.owed).filter(o => finds(has, o.s)).sort((a, b) => (f.order === 'largest' ? b.cents - a.cents : (f.order === 'oldest' ? 1 : -1) * (a.s.a - b.s.a)) || b.cents - a.cents || a.s.id - b.s.id); return { ...out, total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(o => ({ ...stayRow(all, o.s), left: o.cents, late: o.late })), more: list.length > skip + SAYS.rows || undefined }; }
    const list = (view === 'done' ? its.filter(s => s.is === 'done' && there(s)) : counted.filter(s => s.is === 'open')).sort(ORDER[f.order] || (view === 'open' && !all.ways.size ? (a, b) => (a.paid - a.back >= a.due) - (b.paid - b.back >= b.due) || ORDER.newest(a, b) : ORDER[view === 'done' ? 'newest' : 'oldest'])), fresh = view === 'open' && !skip && all.pays.length ? fits(all) : null;
    return { ...out, total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(s => stayRow(all, s)), more: list.length > skip + SAYS.rows || undefined, found: fresh ? new Set(fresh.ties.map(t => t.stay.id)).size || undefined : undefined, near: fresh ? sum(fresh.near, x => x.stays.length) || undefined : undefined, busy: working.has(me.id) || undefined };
  }
  const sourceOf = (all, c) => { const its = all.pays.filter(p => p.conn && N(p.conn.id) === c.id), accts = new Map(); for (const p of its) accts.set(p.acct, (accts.get(p.acct) || 0) + 1); return { h: c.handle, name: c.name, app: c.service, born: (c.adapter && c.adapter.born) || '', own: c.own, n: its.length, first: its.length ? its.map(p => p.date).sort()[0] : '', last: its.length ? its.map(p => p.date).sort().pop() : '', accts: [...accts].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n) }; };
  // The number beside the tab: of the payouts that should have come by now, the share that is reconciled, in percent. null while they are still being read
  async function count(me) { const at = me.viaKey ? null : await ids(); if (!at) return 0; const came = await portfolio.tookIn(me, { wait: 3000 }); if (!came || !came.some) return came && 0; const all = await read(me, at, { wait: 3000 }); if (!all) return null; const its = all.any ? all.stays.filter(s => s.counts && !s.l.off) : []; return its.length ? Math.floor(its.filter(s => s.is === 'done').length / its.length * 100) : 0; }

  /** For Today (apps/7970729.js): the payouts that should have come by now and did not, the one due longest first: { n, sums, rows }. `none`: no account is connected that would say what came, so nothing is called late. null while it is still
      being read @param {any} me @param {{ most?: number, wait?: number }} [how] */
  async function late(me, { most = 10, wait = 3000 } = {}) {
    const none = { n: 0, sums: [], rows: [] }, at = !me || me.viaKey ? null : await ids(), came = at ? await portfolio.tookIn(me, { wait }) : { any: false }; if (!came || !came.some) return came && (came.any ? { ...none, none: true } : none); const all = await read(me, at, { wait }); if (!all || !all.any) return all && none;
    const its = all.stays.filter(s => s.is === 'open' && s.by < all.today && !s.l.off).sort(ORDER.oldest); return { n: its.length, sums: money(its.map(s => [s.cur, s.due])), rows: its.slice(0, most).map(s => stayRow(all, s)) };
  }

  const NOT_YET = () => Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment");
  const whole = async me => { signedIn(me); const at = await ids(), all = at && await read(me, at, { wait: 60000 }); if (!all) throw new pub.Say(NOT_YET()); if (!all.any) throw new pub.Refuse(Sx('SayWhatYourListingsWerePaidIsShownToWhoeverMade45af', "What your {listings} were paid is shown to whoever made the {connection} that brings them in, and to whoever runs {a space} it is shared with")); return { at, all }; };
  const stayAt = (all, h) => { const s = all.stays.find(x => low(x.h) === low(h)); if (!s) throw new pub.Refuse(Sx('SayThatIsNotAReservationYouCanReconcile', "That is not {a reservation} you can reconcile")); return s; }, payAt = (all, h) => { const p = all.pays.find(x => low(x.h) === low(h)); if (!p) throw new pub.Refuse(Sx('SayThatIsNotATransactionOfAnAccountYouConnected', "That is not a transaction of an account you connected")); return p; };
  const near$ = (all, x) => ({ apart: all.apart, curs: M.currencies(known(all)), most: SAYS.most, late: SAYS.late, first: SAYS.offers, ...x });

  /* GET /api/reconciliation/one?stay= | ?pay=: one of them, with what it is matched to, or what may be its other half. &q= looks among all of them instead */
  async function one(me, f = {}) {
    const { all } = await whole(me), has = words(f.q), { S, P } = all, open = all.pays.filter(p => p.state === 'open' || p.state === 'part'), kept = M.currencies(known(all)), alike = (p, s) => { const cur = p.cur || kept.get(p.acct); return !cur || !s.cur || cur === s.cur; };
    if (f.pay) {
      const p = payAt(all, f.pay), left = all.stays.filter(s => s.is !== 'done' && !s.state && alike(p, s)), its = has.length ? left.filter(s => (h => has.every(w => h.includes(w)))(low([s.code, s.l.t, s.name, dayOf(s.a), (s.due / 100).toFixed(2)].join(' ')))) : left.filter(s => (!p.who || s.ch === p.who) && s.sent <= p.day + 3 && s.sent >= p.day - SAYS.late);
      return { ok: true, pay: { ...payRow(all, p), details: p.details, tid: p.tid, conn: p.conn && p.conn.name }, stays: p.stays.map(id => stayRow(all, S.get(id))), offers: p.state === 'done' || has.length ? [] : M.uses(p, near$(all, { stays: left })).map(o => ({ stays: o.stays.map(s => stayRow(all, s)), off: o.off, late: o.late, why: o.why })),
        rows: p.state === 'aside' ? [] : its.sort((a, b) => Math.abs(p.day - a.sent) - Math.abs(p.day - b.sent) || a.id - b.id).slice(0, SAYS.rows).map(s => stayRow(all, s)) };
    }
    const s = stayAt(all, f.stay), far = p => Math.abs(s.due - p.cents) / s.due + Math.abs(p.day - (s.by ?? s.z)) / SAYS.late, rule = all.rules.find(r => s.terms.some(t => t.rule === r.h)), found = has.length ? open.filter(p => alike(p, s) && (h => has.every(w => h.includes(w)))(low([p.text, p.details, p.acct, p.date, (p.cents / 100).toFixed(2)].join(' ')))).sort((a, b) => far(a) - far(b)).slice(0, SAYS.offers * 2).map(p => ({ pays: [p], stays: [s], off: s.due - p.cents, late: 0, why: 'asked' })) : s.is === 'done' ? [] : (own => M.offers(own, near$(all, { stays: [own, ...all.stays.filter(x => x !== s && x.is !== 'done' && !x.state)], pays: all.pays.filter(p => p.state === 'open') })))({ ...s, got: s.state ? s.state.came : 0 });
    return { ok: true, stay: { ...stayRow(all, s), fee: s.fee, got: s.paid - s.back, rule: rule && { h: rule.h, title: rule.title } }, pays: s.state ? s.state.pays.map(id => ({ ...payRow(all, P.get(id)), how: (all.ties.find(t => t.pay === id && t.stay === s.id) || {}).how || '' })) : [], with: s.state ? s.state.with.map(id => stayRow(all, S.get(id))) : [],
      offers: found.map(o => ({ pay: payRow(all, o.pays[0]), stays: o.stays.map(x => ({ h: x.h, code: x.code, t: x.l.t, cents: x.due, cur: x.cur, a: dayOf(x.a) })), off: o.off, late: o.late, why: o.why })) };
  }

  /* ---------- what is written ---------- */
  // each as this file says it: { a, b, v }, a link from one to the other, or { replaces }, one that is taken back
  const write = async (site, me, list) => { for (let i = 0; i < list.length; i += 500) await together(pool, run => mench.writeAll(run, site.id, me.id, list.slice(i, i + 500).map(c => ({ type: c.b ? INCLUDE : REMOVAL, entity_in: c.a, entity_out: c.b, value: c.v, replaces: c.replaces })))); };
  // the interactions that tie two, or take them apart: whatever was said of the pair before gives way
  const says = (all, at, pay, stay, how) => [...(all.pairs.get(pay + ' ' + stay) || []).map(t => ({ replaces: t.id })), ...(how ? [{ a: pay, b: stay, v: at.way[how] }] : [])];

  /* Everything that fits beyond doubt is matched: when the page is opened, when its button is pressed, and whenever a connection has read its transactions (@WhenTransactionsAreRead). One run at a time for a
     member. { ties, stays } */
  const working = new Map(), asks = often(() => SAYS.again);
  async function matchAll(site, me) {
    if (working.has(me.id)) return working.get(me.id);
    const work = (async () => {
      const at = await ids(), all = at && await read(me, at, { wait: 60000 }); if (!all || !all.any || !all.pays.length) return { ties: 0, stays: 0 };
      const t0 = Date.now(), { ties } = fits(all), ms = Date.now() - t0; await write(site, me, ties.flatMap(t => says(all, at, t.pay.id, t.stay.id, t.how)));
      const by = {}; for (const t of ties) by[t.how] = (by[t.how] || 0) + 1; const stays = new Set(ties.map(t => t.stay.id)).size;
      if (ties.length) log('[reconcile] member ' + me.id + ': ' + stays + ' reservations matched to ' + new Set(ties.map(t => t.pay.id)).size + ' of ' + all.pays.length + ' transactions (' + Object.entries(by).map(([k, n]) => k + ' ' + n).join(', ') + '), worked out in ' + ms + ' ms');
      return { ties: ties.length, stays };
    })().finally(() => working.delete(me.id));
    working.set(me.id, work); return work;
  }

  /* POST /api/reconciliation
     { do: 'match' }                                   what fits beyond doubt is matched
     { do: 'tie', pays: [], stays: [], rest }          these transactions are for these reservations. Where they do not add up it says by how much, and does it once `rest` says what the difference is: 'open', more
                                                       is to come or to be matched, or 'fine', that is all there is
     { do: 'untie', stay | pay }                       taken apart again: a reservation from its transactions, or a transaction from its reservations. They are not matched by themselves any more
     { do: 'accept', pays: [] }                        what fits but for a fee (page, ?only=near), of these transactions
     { do: 'settle', stay, note }, { do: 'unsettle', stay }     settled without a transaction, and not
     { do: 'aside', pay, note }, { do: 'back', pay }   for no reservation, and back among the others
     { do: 'since', value }                            from which day on stays are reconciled; empty: from the first day there is money for */
  async function act(site, me, body = {}) {
    signedIn(me); const many = v => [].concat(v ?? []).slice(0, 200), note = line(body.note).slice(0, 300);
    if (body.do === 'match') { if (!working.has(me.id) && !asks(me.id)) throw new pub.Say(Sx('SayTheyWereMatchedAMomentAgoTryAgainLater1bss', "They were matched a moment ago. Try again later")); const r = await matchAll(site, me); return { ok: true, ...r }; }
    const { at, all } = await whole(me), marked = (map, id) => (map.has(id) ? [{ replaces: map.get(id).id }] : []);
    if (body.do === 'tie') {
      const pays = many(body.pays).map(h => payAt(all, h)), stays = many(body.stays).map(h => stayAt(all, h)); if (!pays.length || !stays.length) throw new pub.Say(Sx('SayChooseWhatBelongsTogetherFirst', "Choose what belongs together first"));
      const curs = M.currencies(known(all)), cur = p => p.cur || curs.get(p.acct), odd = pays.find(p => stays.some(s => cur(p) && s.cur && cur(p) !== s.cur)); if (odd) throw new pub.Say(Sx('SayThatTransactionIsInAndTheReservationIn4e8p', "That transaction is in {}, and the {reservation} in {}", cur(odd), stays.find(s => s.cur !== cur(odd)).cur));
      const add = pays.flatMap(p => stays.map(s => ({ pay: p.id, stay: s.id, how: 'hand' }))), now = M.stand({ stays: all.stays, pays: all.pays, ties: [...all.ties.filter(t => !add.some(x => x.pay === t.pay && x.stay === t.stay)), ...add] }), st = now.stays.get(stays[0].id), over = now.pays.get(pays[0].id).over;
      if ((st.state !== 'done' || over) && !['open', 'fine'].includes(body.rest)) return { ok: true, asks: true, came: st.came, due: st.due, cur: stays[0].cur };
      const how = (st.state !== 'done' || over) && body.rest === 'fine' ? 'short' : 'hand'; await write(site, me, [...stays.flatMap(s => marked(all.settled, s.id)), ...pays.flatMap(p => marked(all.aside, p.id)), ...add.flatMap(t => says(all, at, t.pay, t.stay, how))]);
      return { ok: true, stays: stays.length, how };
    }
    if (body.do === 'untie') {
      const s = body.stay && stayAt(all, body.stay), p = body.pay && payAt(all, body.pay), its = all.ties.filter(t => (!s || t.stay === s.id) && (!p || t.pay === p.id)); if (!s && !p) throw new pub.Say(Sx('SayChooseWhatIsToBeTakenApartFirst', "Choose what is to be taken apart first"));
      await write(site, me, its.flatMap(t => says(all, at, t.pay, t.stay, 'apart'))); return { ok: true, ties: its.length };
    }
    if (body.do === 'accept') {
      const want = new Set(many(body.pays).map(low)), its = fits(all).near.filter(x => want.has(low(x.pay.h))), interactions = its.flatMap(x => x.stays.flatMap(s => says(all, at, x.pay.id, s.id, 'hand'))); await write(site, me, interactions); return { ok: true, stays: sum(its, x => x.stays.length) };
    }
    if (body.do === 'settle' || body.do === 'unsettle') { const s = stayAt(all, body.stay), on = body.do === 'settle'; if (on && !note) throw new pub.Say(Sx('SaySayHowItWasSettled', "Say how it was settled")); await write(site, me, [...marked(all.settled, s.id), ...(on ? [{ a: at.settled, b: s.id, v: note }] : [])]); return { ok: true }; }
    if (body.do === 'aside' || body.do === 'back') { const p = payAt(all, body.pay), on = body.do === 'aside'; if (on && p.stays.length) throw new pub.Say(Sx('SayItIsMatchedToAReservationTakeThemApartFirst1q9s', "It is matched to {a reservation}. Take them apart first")); await write(site, me, [...marked(all.aside, p.id), ...(on ? [{ a: at.aside, b: p.id, v: note || '-' }] : [])]); return { ok: true }; }
    if (body.do === 'since') {
      const v = String(body.value ?? '').trim(); if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(dayNo(v)))) throw new pub.Say(Sx('SayThatIsNotADay', "That is not a day")); const conns = [...new Set([...all.conns.values()].flat())];
      const had = conns.length ? await mench.links(q, { entity_in: at.since, entity_out: conns, entity_type: INCLUDE, alone: true }, 'id', 'id') : [];
      await write(site, me, [...had.map(r => ({ replaces: N(r.id) })), ...(v ? conns.map(id => ({ a: at.since, b: id, v })) : [])]); return { ok: true };
    }
    throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
  }
  return { page, count, late, direct, one, act, matchAll };
};
