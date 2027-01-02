// App 7930782 on mench.com: Payout Monitor (born @Reconciliation): what is still to come of each reservation, of the ones ahead and the past ones, whether it is due yet, and which transaction paid it out. The first tab of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What belongs together, and when money is due, is worked out in apps/7930782.match.js, and what is still owed in apps/7930782.board.js. Here it is read from Mench and written on it.

   The money comes from the connections that bring in @PMSTransactions: a spreadsheet at Google Drive (apps/20144.js), a bank through Plaid (apps/7930792.js), the payments guests made through Stripe
   (apps/20326.js), and the files somebody drops in (7930782.file.js). When it is due, and where it comes in, is said by rules, each an intent that references @PayoutRules (apps/7949897.rules.js), whose terms are the entities of @PayoutTerms: so many days after it was booked,
   after check-in or after check-out. A rule may ask what a field says that an operator added to the reservations in their PMS (@CustomFieldPaymentsByBookingReceived = Yes); where the reservation says nothing its listing is
   asked, which holds what its reservations begin with, then the building it is a unit of. One may be for the reservations on a listing where they wait for a home (@WaitingListings), and one may say that no payout comes
   (@NoPayoutComes), from a day on: what one of a stay that ended without a home would have brought is nothing anybody owes. One that names a status (@PMSReservationCanceled) is for the reservations of that status: what is still paid for one that was canceled counts where a rule says so. The rules that name no space hold for everybody. One a space says itself, its payment policy, holds for the listings its connections bring in, and comes before those (`rulesOf`). Who
   paid a deposit is said by the skill #KnowWhatABankStatementSays (apps/7930782.words.js).

   On Mench, each an Include link of the member who did it:

     a transaction -> a reservation        that money is for that stay. Its value names how it was matched, an entity of @ReconciledBy: by the reservation ID, by amount and date, together with others, in parts,
                                           by hand, or by hand with the difference accepted. One that names @ReconciledApart says the opposite: the two were taken apart, and are not matched by themselves again.
                                           No amount is on it: what is tied together is weighed as Mench has it now, so a payout that changes since shows
     @ReconcileSettled -> a reservation    settled without a transaction, with the reason as its value
     @TransactionSetAside -> a transaction it is for no reservation, with the reason
     @ReconcileSince -> a connection       from which day on the stays it brought in are counted, here and wherever a payout is told of. Where nobody says it, from the first day there is money on file
                                           (these three stand under @PrivateValues: no list or search shows them)

   What was done about a payout is an intent on its reservation (apps/7930782.notes.js). One that names a day keeps it from being overdue up to that day.

   A stay is counted among the reconciled once its money should have come through a source that is connected, in days that source has money for. Over the lists stands what is still to come (`overview`), which needs no
   source: what the PMS has on file says it where nothing came in. How much of it is overdue is the number beside the tab (`count`), what Today says (`late`), what the window of a listing or of a reservation says of it
   (`owes`), what a month comes to in Monthly Report (`stood`), and what an AI model is told (apps/5699954.pages.js): one arithmetic, over the same days. From when on it is overdue a rule says (apps/7949897.js), and how
   it went from day to day, and what changed since somebody last looked, is read from what was written (apps/7930782.then.js).

   Who: whoever may change the settings of a listing, as in Arbitrage (settable, apps/3900176.js), and of a bank whoever made the connection to it or runs a space it is shared with. */
const mench = require('../interactions'), together = require('../together'), rules = require('./7949897.rules'), often = require('../often'), warns = require('./7949897'), zones = require('../zones'), M = require('./7930782.match'), B = require('./7930782.board'), bank = require('./7930782.words'), NOTES = require('./7930782.notes'), THEN = require('./7930782.then'), MENU = require('./7930782.menus'), { tally, split, PARTS } = require('./7930776'), { before } = require('./7966592.left'), { dayNo, dayOf } = require('./7930787.pace');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const { INCLUDE, REMOVAL } = require('../ids'), READS = 'MayReadEarnings';      // (whoever was given it sees it all in the spaces they are in, and changes nothing: rights.js)
const N = Number, low = s => String(s ?? '').toLowerCase().replace(/^[@#]/, ''), line = s => String(s ?? '').replace(/\s+/g, ' ').trim(), sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; };
const SAYS = require('../numbers')({ late: 'DaysAPayoutMayBeLate', early: 'DaysAPayoutMayBeEarly', most: 'ReservationsAddedUpAtMost', chance: 'PercentASumMayBeByChance', fee: 'PercentAPaymentFeeMayBe', agree: 'MatchesThatSayACurrency', share: 'PercentOfMatchesThatSayIt',
  offers: 'TransactionsOfferedAtOnce', rows: 'ReconciliationsOnAPage', again: 'MatchesAnHour', days: 'DaysPayoutMonitorLooksBack', parts: 'PartsTheDaysAreDrawnIn', soon: 'DaysAheadThatAreDrawn', drawn: 'DaysPayoutsAreDrawnOver' });
const TYPED = require('../numbers')({ note: 'CharactersInAValue' });      // how long what is typed may be: its window says the same
const ABOUT = 'KnowWhatIsOutstanding';                        // the intent that says how payouts work, by the hashtag it was born with
// from how many days past its last one a payout is overdue, as the rules on Mench say it: null where none does. And for how many days one is, undefined where it is not
const overdue = () => warns.of('Reconciliation').first('late', 'past'), past = days => { const from = overdue(); return from !== null && days >= from ? days : undefined; };
const listed = menu => Object.entries(MENU[menu]).filter(([k]) => k !== '_'), BOTH = new Set(['bank', 'stripe']);
const idsIn = s => String(s || '').toUpperCase().match(/[A-Z0-9][A-Z0-9-]{5,}/g) || [];      // what could be the ID of a reservation, in the words of a bank

/* `tasks`: the app Tasks, and `asking` what the tasks that ask for what is overdue need besides ({ read, accounts, all, OPEN, LIMITS, GRANTED }, 7930782.tasks.js); `disputed(me)`: the loop that makes a task of each payment somebody disputes at
   Stripe, { loop, space } (20326.disputes.js). `notes`: what was done about a payout (7930782.notes.js); `change` and `writes`: changes one line of an intent, and says who may (apps/4592.js); `file`: what somebody drops in (7930782.file.js) */
module.exports = ({ q, pool, pub, pms, portfolio, rates, born, byWhom, tasks, asking = {}, notes = { of: async () => new Map() }, change, writes, file = async () => ({ ok: false }), disputed = async () => undefined, spaces = require('../spaces'), log = () => {} }) => {
  async function ids() {
    const at = await born.idsOf(q, ['PayoutRules', 'PMSNights', 'WaitingListings', 'ReconcileSettled', 'TransactionSetAside', 'ReconcileSince', ...listed('ReconciledBy').map(x => x[1]), ...listed('PayoutTerms').map(x => x[1])]), of = h => N(at[low(h)]) || 0;
    const out = { rules: of('PayoutRules'), nights: of('PMSNights'), waits: of('WaitingListings'), settled: of('ReconcileSettled'), aside: of('TransactionSetAside'), since: of('ReconcileSince'), way: Object.fromEntries(listed('ReconciledBy').map(([k, h]) => [k, '@' + of(h)])), terms: listed('PayoutTerms').map(([k, h]) => [of(h), k]).filter(x => x[0]) };
    return out.rules && out.settled && out.aside && out.since && Object.values(out.way).every(v => v !== '@0') ? { ...out, ways: new Map(Object.entries(out.way).map(([k, v]) => [v, k])) } : null;
  }
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };

  // the payout rules there are, as the arithmetic reads them, each with the spaces it is of. `channels`: every channel, by its entity, with the key apps/3900264.bookings.js knows it by (apps/3900176.js); `statuses`: the entity of each status, by its name
  const terms = async (at, channels, statuses = new Map()) => (await rules.read(q, { of: at.rules, when: new Map([[at.nights, 'nights']]), words: await portfolio.ownFields(), does: new Map([...at.terms, [at.waits, 'waits'], ...[...channels].map(([id, c]) => [id, 'ch ' + c.key]), ...[...statuses.values()].map(id => [id, 'is ' + id])]), by: await byWhom(), spaces })).filter(r => !r.odd.length).map(M.ruleOf);
  // The spaces a listing is of, the nearest first (the ones its connections are shared with, then those above them), and its rules, as groups, of which the first that says something of a stay is gone by: those of these spaces,
  // in that order, then those that hold for everybody. `conns`: the connections that bring it in
  function rulesOf(said, held) {
    const every = said.filter(r => !r.spaces.length), by = new Map(); for (const r of said) for (const id of r.spaces) by.set(id, [...(by.get(id) || []), r]);
    const had = new Map(); return conns => { const key = conns.map(c => c.id).join(' '); if (!had.has(key)) { const own = [...new Set(conns.flatMap(c => [...(c.spaces || []), c.company]).map(N))].filter(id => held.byId.has(id)), of = [...new Set([...own, ...own.flatMap(id => spaces.above(held, id))])]; had.set(key, { spaces: of, own, rules: of.filter(id => by.has(id)).map(id => by.get(id)).concat([every]) }); } return had.get(key); };
  }
  /** For Today (apps/7970729.js): the keys of the channels whose guests pay the host themselves: a payout rule says that their money comes through Stripe, and none that it comes into the bank. Every other channel was paid by its guest and
      pays the host later, and of one no rule names nobody knows @param {Map<number, { key: string }>} channels */
  async function direct(channels) {
    const at = await ids(), said = at ? (await terms(at, channels)).filter(r => !r.spaces.length && [r.booked, r.in, r.out].some(d => d !== null) && !r.never) : [], by = (/** @type {string} */ via) => new Set(said.filter(r => r.via.includes(via)).flatMap(r => [...r.ch])), bank = by('bank'); return new Set([...by('stripe')].filter(k => !bank.has(k)));
  }

  /* Everything this member looks after, weighed: { any, today, stays, gone: those that were canceled in the days the chart is of and pay nothing any more, pays, ties, apart, settled, aside, rules, sources, ways, since, own, tags, ids, homes }; null while it is still being read. `since`: the first day that is
     counted, `own` where a member said it. Where nobody did and nothing is connected it is the first day of this year, and that of the last one for as long as what is still owed is looked for in it (SAYS.days). `old`: the
     first day what is still owed is looked for at all, before the days the overview is of. `ids`: the entities of the tags and of the channels, by their names. `chs`: what each channel is called, by its entity. `homes`: what each listing is called, by its handle.
     A stay: { id, h, code, l (its listing), ch, name, a, z, due, fee, keeps (what of `due` its channel keeps), says (what its own fields say, where a rule asks for one), waits (it is on a listing where reservations wait for a home), status, and where it does not go ahead
     off, c (the day it was canceled) and still (the rule by which it is paid for all the same), terms, never (from which day on nothing is to come of it, and by which rule), notes
     (what was done about it, the newest first) and wait (the day it waits for, by those), by (the day its money should have come), is: 'done' | 'open' | 'coming' | 'before' | 'nowhere' | 'never', state } */
  async function read(me, at, { wait, action } = {}) {
    const [got, conns] = await Promise.all([portfolio.takings(me, [at.settled, at.aside], [...at.ways.keys()], { wait, action }), pms.overview(me, { of: 'PMSTransactions' })]);
    if (!got || got.none || !got.any) return got && { none: !!got.none, any: false };
    const today = dayNo(got.today || new Date().toISOString()), from = new Map(), gives = conns.filter(c => (c.kinds.get('PMSTransactions') || 'none') !== 'none'); for (const c of got.conns) for (const id of [c.id, ...(c.kin || [])]) from.set(N(id), c);
    const said = await terms(at, got.channels, got.statusIds), fields = [...new Set(said.flatMap(r => r.when).filter(c => c.says !== undefined).map(c => c.key))].map(k => N(k.slice(6))), says = await portfolio.saying(me, fields, [...got.stays, ...got.listings].map(x => x.id)), held = await spaces.now(), of = rulesOf(said, held);
    const by = new Map(got.listings.map(l => [l.id, l])), codes = new Map(); for (const l of got.listings) { if (l.up) l.over = (by.get(l.up) || {}).h; Object.assign(l, of([...new Set((got.keepers.get(l.id) || []).map(id => from.get(N(id))).filter(Boolean))])); }
    const say = (f, ...ids) => { for (const id of ids) { const v = id && says.get(id) && says.get(id).get(f); if (v) return v; } };
    const gone = [], places = new Map(got.listings.map(l => [low(line(l.t)), l.id]));
    const stays = got.stays.map(s => { const l = by.get(s.on), a = dayNo(s.a), z = Math.max(a + 1, dayNo(s.z)), x = { ...s, l, up: l.up || 0, name: s.ch, ch: s.key, a, z, b: Math.min(dayNo(s.b), a), nights: z - a, got: 0, waits: got.waiting.has(s.on), statusId: got.statusIds.get(low(s.status)), c: s.cAt ? dayNo(zones.dayIn(got.zones.get(s.on) || 'UTC', s.cAt)) : undefined }; if (fields.length) x.says = Object.fromEntries(fields.map(f => ['field ' + f, say(f, s.id, s.on, l.up)])); const ruled = l.rules.flat(); if (s.off) x.still = M.stillOf(x, ruled, rules.holds); x.terms = termed(x); x.never = M.neverOf(x, ruled, rules.holds); return x; }).filter(x => (!B.lost(x) && x.due > 0) || (x.due > 0 && x.paid - x.back > 0) || (x.c >= today - SAYS.drawn && gone.push(Object.assign(x, { state: null, by: null, is: 'off', notes: [] })) < 0));       // (one that was canceled and pays nothing more is among them only where something was paid for it: that is matched to its transaction)
    // what the channel of each keeps of its total payout: its fee, where the payout its PMS says still holds that (of which channels it does, Monthly Report tells: before, apps/7966592.left.js), and nothing where the channel took it first
    const net = s => (s.total ?? s.due) - (s.taxes || 0), full = before([...stays, ...gone].map(s => ({ ch: s.ch, of: { gross: net(s), fee: s.fee, fare: s.fare ?? net(s) - (s.cleaning || 0), clean: s.cleaning || 0 } }))); for (const s of [...stays, ...gone]) s.keeps = full.get(s.ch) ? Math.max(0, Math.min(s.fee, s.due)) : 0;
    for (const s of stays) for (const c of idsIn(s.code)) codes.set(c, [...(codes.get(c) || []), s.id]);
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
      s.is = settled.has(s.id) || (st && st.state === 'done') ? 'done' : B.never(s, today) ? 'never' : s.by === null ? 'nowhere' : s.by > today ? 'coming' : s.counts ? 'open' : 'before'; if (s.is === 'never') s.counts = false;
    }
    const S = new Map(stays.map(s => [s.id, s])), said$ = await notes.of(me, S); for (const s of stays) { if (settled.has(s.id)) s.note = String(settled.get(s.id).value || ''); s.notes = said$.get(s.id) || []; s.wait = NOTES.waits(s.notes); }
    for (const p of pays) { const st = stands.pays.get(p.id); p.state = aside.has(p.id) ? 'aside' : st ? st.state : 'open'; p.over = st ? st.over : 0; p.stays = st ? st.stays : []; }
    return { any: true, sets: got.own !== false, today, stays, listings: got.listings, gone, pays, ties, pairs, apart, settled, aside, rules: said, sources: gives, ways, since: since || (ways.size ? 0 : year), own: since, old: since || Math.min(year, ...Object.values(first)), tags: got.tags, zones: got.zones, ids: { tag: got.tagIds, status: got.statusIds, by: new Map([...got.channels].map(([id, c]) => [low(line(c.name)), id])) }, homes: new Map(got.listings.map(l => [low(l.h), l.t])), chs: new Map([...got.channels].map(([id, c]) => [id, line(c.name)])), first, conns: got.keepers, S, P: new Map(pays.map(p => [p.id, p])) };
  }
  // when the money of a stay may come: by the first group of the rules its listing goes by that says so
  const termed = s => { for (const some of s.l.rules) { const its = M.termsFor(s, some, rules.holds); if (its.length) return its; } return []; };
  // from which day on the stays these connections brought in are reconciled: the newest anybody said, 0 where nobody did
  async function sinceOf(at, conns) { const [r] = conns.length ? await mench.links(q, { entity_in: at.since, entity_out: conns, entity_type: INCLUDE, alone: true }, 'value', 'id + 0 DESC', 1) : []; return r && /^\d{4}-\d{2}-\d{2}$/.test(r.value || '') ? dayNo(r.value) : 0; }
  // what fits now and is not on Mench yet
  const fits = all => M.match({ stays: all.stays.filter(s => !all.settled.has(s.id)).map(s => ({ ...s, got: !s.state ? 0 : s.state.state === 'done' || s.state.with.length ? s.due : s.state.came })), pays: all.pays.filter(p => p.state !== 'aside'), apart: all.apart, known: known(all), most: SAYS.most, chance: SAYS.chance, fee: SAYS.fee, certain: SAYS });
  const curs = all => M.currencies(known(all), SAYS), known = all => all.ties.map(t => ({ pay: all.P.get(t.pay), stay: all.S.get(t.stay) })).filter(t => t.pay && t.stay);

  /* ---------- the page ---------- */
  const stayRow = (all, s) => { const st = s.state, mark = all.settled.get(s.id), its = st ? st.pays.map(id => all.P.get(id)) : [];
    return { h: s.h, code: s.code, t: s.l.t, ch: s.name, a: dayOf(s.a), z: dayOf(s.z), cents: s.due, least: (v => (v < s.due ? Math.floor(v) : undefined))(M.leastOf(s)), cur: s.cur, by: s.by === null ? '' : dayOf(s.by), late: s.is === 'open' ? past(all.today - s.by) : undefined, is: s.is, part: st && st.state === 'part' ? { came: st.came, due: st.due, n: st.with.length } : undefined, pms: s.paid - s.back >= s.due ? 'paid' : s.paid - s.back > 0 ? 'part' : 'none', off: s.off ? s.status : undefined, gone: s.off && s.c ? dayOf(s.c) : undefined,
      how: mark ? '' : st && st.state === 'done' ? (all.ties.filter(t => t.stay === s.id).pop() || {}).how : undefined, note: s.note, did: s.notes.length ? { ...noteRow(s.notes[0]), n: s.notes.length } : undefined, paid: its.length ? { day: its.map(p => p.date).sort().pop(), n: its.length, cents: st.came, with: st.with.length, less: st.off } : undefined, guest: s.guest || undefined }; };
  const noteRow = x => ({ h: x.h, says: x.says, by: x.by, at: new Date(x.at).toISOString(), until: x.until ? dayOf(x.until) : undefined });
  const payRow = (all, p) => ({ h: p.h, day: p.date, cents: p.cents, cur: p.cur, text: p.text || p.details, acct: p.acct, category: p.category, tags: p.tags, code: p.code, place: p.place, who: p.payer, via: p.via, is: p.state, over: p.over || undefined, note: all.aside.has(p.id) ? String(all.aside.get(p.id).value || '') : undefined,
    stays: p.stays.map(id => all.S.get(id)).filter(Boolean).map(s => ({ h: s.h, code: s.code, t: s.l.t })) });
  const money = list => { const by = new Map(); for (const [cur, cents] of list) by.set(cur, (by.get(cur) || 0) + cents); return [...by].map(([cur, cents]) => ({ cur, cents })).sort((a, b) => b.cents - a.cents); };
  const words = s => low(s).split(/\s+/).filter(Boolean);
  const finds = (has, s) => !has.length || (h => has.every(w => h.includes(w)))(low([s.code, s.l.t, s.name, s.guest, (s.due / 100).toFixed(2), s.note].join(' ')));
  // what a page was asked to show: the listings Genie is on for unless it says otherwise, one channel, one month its money was due in, some words
  const asked = (all, f) => { const has = words(f.q), genie = f.genie ?? 'on'; return s => (!genie || (genie === 'on') === !s.l.off) && (!f.pms || (f.pms === 'active') === !s.l.inactive) && (!f.month || (s.by !== null && dayOf(s.by).slice(0, 7) === f.month)) && finds(has, s); };
  const ORDER = { oldest: (a, b) => (a.by ?? a.a) - (b.by ?? b.a) || a.id - b.id, newest: (a, b) => (b.by ?? b.a) - (a.by ?? a.a) || b.id - a.id, largest: (a, b) => b.due - a.due || a.id - b.id };

  // the connectors money can be read from, as Mench says each: [{ born, h, name, cover, about, own: how many of these connections are the member's }]
  async function connectors(all) {
    const list = pms.bringing('PMSTransactions'), at = await born.idsOf(q, list), rows = await mench.entities(q, { id: Object.values(at) }, 'id, handle, name, cover, bio');
    return list.map(b => ({ b, u: rows.find(r => N(r.id) === N(at[low(b)])) })).filter(x => x.u).map(({ b, u }) => ({ born: low(b), h: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.bio || '').split('\n')[0], n: all.sources.filter(c => c.adapter && low(c.adapter.born) === low(b)).length })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /* What is still to come of the stays of some days, by the day each begins (overview, apps/7930782.board.js), of the listings Genie is on for: from so many `days` back on, or 'all' of them, with whatever is ahead, or `from` one
     day `to` another (where nobody chose any it is all of them from the day a member said counting begins, and where none was said the last SAYS.days of them: `usual`); of the listings with one `tag`, a unit having those of its building too, `by` one channel, and of one `status`, each by its entity, or by its name. Sums in several currencies are added up at the average market rate
     (apps/7970176.js). Asked for nothing, it is what Payout Monitor opens on, and what every other place says of it */
  const OVER = ['days', 'from', 'to', 'tag', 'by', 'status'];      // what can be chosen over it, as the address calls each
  const dayIn = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') && dayNo(v)) || 0, nameOf = (ids, v) => { const id = /^\d+$/.test(line(v)) ? N(v) : 0; return id ? ([...ids].find(x => N(x[1]) === id) || ['#' + id])[0] : line(v); };      // (one that is no more finds nothing)
  const usual = all => (all.own ? 'all' : SAYS.days);
  async function overview(all, f = {}) {
    const stays = all.stays.filter(s => !s.l.off), from = dayIn(f.from), days = f.days === 'all' ? 'all' : Math.min(9999, Math.round(N(f.days))) || usual(all), by = await rates.of([...new Set(stays.map(s => s.cur))]);
    const seen = B.overview(stays, { today: all.today, days, from, to: from && dayIn(f.to), since: all.own, old: all.old, tag: nameOf(all.ids.tag, f.tag), by: nameOf(all.ids.by, f.by), status: nameOf(all.ids.status, f.status), tagsOf: s => [...(all.tags.get(s.on) || []), ...(all.tags.get(s.up) || [])], worth: c => (by.get(c) || {}).worth || 0, most: SAYS.rows, parts: SAYS.parts, soon: SAYS.soon, overdue: overdue() });
    const { before, none, ...board } = seen.board, dates = x => ({ from: dayOf(x.from), to: x.to ? dayOf(x.to) : '' }), known = (list, ids) => list.map(x => ({ id: ids.get(low(x.name)), ...x }));
    return { ...seen, worth: by, board: { ...board, ...dates(board), ...(!from && days === 'all' && all.own ? { from: dayOf(all.own) } : {}), before: { ...before, ...dates(before) }, none: none.map(({ rule, ...x }) => ({ h: rule, title: (all.rules.find(r => r.h === rule) || { title: '' }).title, ...x })), days: from ? '' : String(days), usual: String(usual(all)), since: all.own ? dayOf(all.own) : '', tags: known(board.tags, all.ids.tag), channels: known(board.channels, all.ids.by), statuses: known(board.statuses, all.ids.status) } };
  }
  // What the reservations ahead bring in, of a guest who is staying now or still to arrive: the total payout of each and its parts down to what the homeowner gets (split), by currency, by channel and by listing (tally, apps/7930776.js): as many of them as the overview is of
  function aheadOf(all, seen) {
    const its = all.stays.filter(s => !s.l.off && !s.off && s.z > all.today && seen.on(s) && seen.fits(s)); if (!its.length) return undefined;
    const t = tally(its.map(s => ({ cur: s.cur, ch: s.name, now: s.a <= all.today, home: { h: s.l.h, t: s.l.t }, ...split(s) })), seen.worth, PARTS), more = (t.homes || []).length - SAYS.rows; return more > 0 ? { ...t, homes: t.homes.slice(0, SAYS.rows), homesMore: more } : t;
  }
  // One payout in a list: what is due of it, or, of one that is not due yet or where that alone is asked for (`later`), what is still to come; by when; how it stands; and of a stay that goes on being paid, what comes later
  const dueRow = (all, o, later = !o.cents) => ({ ...stayRow(all, o.s), left: later ? o.later : o.cents, by: o.s.terms.length ? dayOf(later ? o.next : o.by) : '', late: later ? undefined : o.late ?? undefined, wait: !later && o.wait ? dayOf(o.wait) : undefined, stand: later ? 'later' : o.late !== null ? 'late' : o.wait ? 'wait' : 'now', more: (!later && o.later) || undefined, ...parts(o.s) });
  // ...and of one nothing is to come of, what would have been
  const noneRow = (all, o) => ({ ...stayRow(all, o.s), left: o.cents + o.later, stand: 'never', ...parts(o.s) });
  // ...and of one that changed since somebody looked, how much of it did, and on which day: [stay, cents, when]
  const newRow = (all, k, [s, left, at], now) => (k === 'late' && now.has(s) ? dueRow(all, now.get(s)) : { ...stayRow(all, s), left, stand: k, on: at ? zones.dayIn(all.zones.get(s.on) || 'UTC', at) : '', ...parts(s) });
  const parts = s => ({ fee: s.keeps || undefined, owner: s.owner ?? undefined, cleaning: s.cleaning ?? undefined, taxes: s.taxes ?? undefined }), lateOnes = seen => seen.its.filter(o => o.late !== null).sort((a, b) => b.late - a.late || a.s.id - b.s.id);

  /* GET /api/reconciliation: how it all stands, and the rows of one view, so many at a time (`skip`). ?board=1: with what is still to come over it. The view `payouts` lists that, all of it or some (?owed=late: some,
     apps/7930782.board.js; 'new-late' and its like: what changed since this member last looked, apps/7930782.then.js; 'paid': those all of whose money is there; 'never': those a rule says nothing is to come of). ?only=near: what fits but for a fee. ?only=some: all that the list holds, of which something can be done at once, each by its handle with its amount */
  async function page(me, f = {}) {
    signedIn(me); const at = await ids(); if (!at) return { ok: true, ready: false };
    const all = await read(me, at, { action: READS }); if (!all) return { ok: true, ready: true, loading: true };
    if (!all.any) return { ok: true, ready: true, none: all.none, may: false, rows: [] };
    if (f.only === 'near') return { ok: true, near: fits(all).near.sort((a, b) => b.pay.day - a.pay.day || b.pay.id - a.pay.id).map(x => ({ pay: payRow(all, x.pay), stays: x.stays.map(s => stayRow(all, all.S.get(s.id))), off: Math.round(x.off * 10) / 10 })) };
    const view = MENU.ReconcileViews[f.view] ? f.view : f.view ? 'open' : 'payouts', fit = asked(all, f), its = all.stays.filter(fit), mine = its.filter(s => s.counts), ch = low(f.channel), there = s => !ch || low(s.name) === ch, skip = Math.max(0, N(f.skip) || 0);
    const counted = mine.filter(there), done = counted.filter(s => s.is === 'done'), coming = its.filter(s => s.is === 'coming' && there(s)), nowhere = its.filter(s => s.is === 'nowhere' && s.z <= all.today && there(s) && s.a >= (all.since || Math.min(...Object.values(all.first), all.today))), chs = new Map();
    for (const s of mine) { const x = chs.get(s.name) || chs.set(s.name, { name: s.name, n: 0, done: 0 }).get(s.name); x.n++; if (s.is === 'done') x.done++; }
    const seen = f.board || view === 'payouts' ? await overview(all, f) : null, months = [...new Set(all.stays.filter(s => s.counts).map(s => dayOf(s.by).slice(0, 7)))].sort().reverse(), out = { ok: true, ready: true, may: true, reads: !all.sets || undefined, today: dayOf(all.today), board: f.board ? { ...seen.board, ahead: aheadOf(all, seen), asks: tasks ? await chase.open(me, all.chs) : undefined } : undefined, view, since: all.since ? dayOf(all.since) : '', first: all.ways.size && isFinite(Math.min(...Object.values(all.first))) ? dayOf(Math.min(...Object.values(all.first))) : '',
      sources: all.sources.map(c => sourceOf(all, c)), connect: await connectors(all), about: await born.tagOf(q, ABOUT), ways: [...all.ways], months, channels: [...chs.values()].sort((a, b) => b.n - a.n),
      sum: { n: counted.length, done: done.length, all: its.filter(s => s.is === 'done' && there(s)).length, due: money(counted.map(s => [s.cur, s.due])), got: money(done.map(s => [s.cur, s.due])), coming: { n: coming.length, due: money(coming.map(s => [s.cur, s.due])) }, nowhere: { n: nowhere.length, ways: [...new Set(nowhere.flatMap(s => s.terms.map(t => t.via)))] }, pms: { paid: counted.filter(s => s.is !== 'done' && s.paid - s.back >= s.due).length, not: counted.filter(s => s.is !== 'done' && s.paid - s.back < s.due).length } } };
    if (view === 'accounts') return { ...out, says: bank.said(), rules: await rulesSaid(all), disputes: out.sources.some(c => low(c.born) === 'stripe' && !c.waits) ? await disputed(me) : undefined, total: 0, rows: [] };
    if (view === 'transactions') {
      const has = words(f.q), list = all.pays.filter(p => (!f.state || p.state === f.state) && (!ch || low(p.payer) === ch) && (!f.month || p.date.slice(0, 7) === f.month) && (!has.length || (h => has.every(w => h.includes(w)))(low([p.text, p.details, p.acct, p.category, p.tags, p.code, p.place, (p.cents / 100).toFixed(2)].join(' '))))).sort((a, b) => f.order === 'largest' ? b.cents - a.cents : f.order === 'oldest' ? a.day - b.day || a.id - b.id : b.day - a.day || b.id - a.id);
      return { ...out, months: [...new Set(all.pays.map(p => p.date.slice(0, 7)))].sort().reverse(), channels: undefined, payers: [...new Set(all.pays.map(p => p.payer).filter(Boolean))].sort(), states: Object.fromEntries(listed('TransactionStates').map(([k]) => [k, all.pays.filter(p => p.state === k).length])), total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(p => payRow(all, p)), more: list.length > skip + SAYS.rows || undefined };
    }
    const every = list => ({ ok: true, every: list.map(s => ({ h: s.h, cents: s.left ?? s.due, cur: s.cur })) });
    if (view === 'payouts') {
      const has = words(f.q), which = line(f.owed), [, how, home] = /^([a-z]*)@(.+)$/i.exec(which) || [], later = (how || which) === 'later' || /^in-/.test(which), by = o => (later || !o.cents ? o.next : o.by), sort = f.order === 'largest' ? (a, b) => (b.cents + b.later) - (a.cents + a.later) : f.order === 'newest' ? (a, b) => by(b) - by(a) : (a, b) => by(a) - by(b);
      if (which === 'paid') { const list = seen.paid.filter(s => finds(has, s)).sort((a, b) => (f.order === 'largest' ? b.due - a.due : (f.order === 'oldest' ? 1 : -1) * (a.a - b.a)) || a.id - b.id); return { ...out, total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(s => ({ ...stayRow(all, s), stand: 'paid', ...parts(s) })), more: list.length > skip + SAYS.rows || undefined }; }
      if (/^new-/.test(which)) {
        const when = ([s, , at]) => at || (s.by ?? s.a) * 864e5, list = (await then.listed(me, all, f, which)).filter(x => finds(has, x[0])).sort((a, b) => (f.order === 'largest' ? b[1] - a[1] : (f.order === 'oldest' ? 1 : -1) * (when(a) - when(b))) || a[0].id - b[0].id), now = new Map(seen.its.map(o => [o.s, o])), k = which.slice(4); if (f.only === 'some') return every(list.map(([s, left]) => ({ ...s, left })));
        return { ...out, total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(x => newRow(all, k, x, now)), more: list.length > skip + SAYS.rows || undefined };
      }
      const list = B.some(seen, which).filter(o => finds(has, o.s)).sort((a, b) => sort(a, b) || a.s.id - b.s.id); if (f.only === 'some') return every(list.map(o => ({ ...o.s, left: later || !o.cents ? o.later : o.cents })));
      return { ...out, called: home ? all.homes.get(low(home)) || '' : undefined, total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(o => (which === 'never' ? noneRow(all, o) : dueRow(all, o, later || !o.cents))), more: list.length > skip + SAYS.rows || undefined };
    }
    const list = (view === 'done' ? its.filter(s => s.is === 'done' && there(s)) : counted.filter(s => s.is === 'open')).sort(ORDER[f.order] || (view === 'open' && !all.ways.size ? (a, b) => (a.paid - a.back >= a.due) - (b.paid - b.back >= b.due) || ORDER.newest(a, b) : ORDER[view === 'done' ? 'newest' : 'oldest'])), fresh = view === 'open' && !skip && all.sets && all.pays.length ? fits(all) : null;
    if (f.only === 'some') return every(view === 'done' ? list.filter(s => all.settled.has(s.id)) : list);
    return { ...out, total: list.length, rows: list.slice(skip, skip + SAYS.rows).map(s => stayRow(all, s)), more: list.length > skip + SAYS.rows || undefined, found: fresh ? new Set(fresh.ties.map(t => t.stay.id)).size || undefined : undefined, near: fresh ? sum(fresh.near, x => x.stays.length) || undefined : undefined, busy: working.has(me.id) || undefined };
  }
  // The rules a page tells of: those the listings go by, each once, a space's own first, with the name of that space; and how many reservations of the days it opens on, and ahead, are due by each (`n`)
  async function rulesSaid(all) {
    const used = new Set(all.stays.map(s => s.l).flatMap(l => l.rules.flat()).map(r => r.h)), held = await spaces.now(), seen = await overview(all), by = new Map(); for (const s of all.stays) if (!s.l.off && !B.lost(s) && seen.on(s)) for (const h of new Set(s.is === 'never' ? [s.never.rule] : [...s.terms.map(t => t.rule), ...(s.off ? [s.still] : [])])) by.set(h, (by.get(h) || 0) + 1);
    return pub.titled(q, all.rules.filter(r => used.has(r.h)).sort((a, b) => !!b.spaces.length - !!a.spaces.length || a.id - b.id).map(r => ({ h: r.h, title: r.title, about: r.about, of: r.spaces.map(id => (held.byId.get(id) || {}).name).filter(Boolean).join(', ') || undefined, n: by.get(r.h) || 0 })), 'about');      // (what a skill names is called by its handle)
  }
  const sourceOf = (all, c) => { const its = all.pays.filter(p => p.conn && N(p.conn.id) === c.id), accts = new Map(); for (const p of its) accts.set(p.acct, (accts.get(p.acct) || 0) + 1); return { h: c.handle, name: c.name, app: c.service, born: (c.adapter && c.adapter.born) || '', own: c.own, waits: c.waits || undefined, wrong: c.wrong, n: its.length, first: its.length ? its.map(p => p.date).sort()[0] : '', last: its.length ? its.map(p => p.date).sort().pop() : '', accts: [...accts].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n) }; };

  /** What is overdue, as Payout Monitor says it where nothing is chosen, for Today (apps/7970729.js) and the number beside the tab: { n, sums, rows, days: how many days back it looks, or 'all' }, the one overdue
      longest first. null while it is still being read @param {any} me @param {{ most?: number, wait?: number }} [how] */
  async function late(me, { most = 10, wait = 3000 } = {}) {
    const none = { n: 0, sums: [], rows: [], days: SAYS.days }, at = !me || me.viaKey ? null : await ids(), all = at ? await read(me, at, { wait, action: READS }) : { any: false }; if (!all || !all.any) return all && none;
    const list = lateOnes(await overview(all)); return { ...none, days: usual(all), n: list.length, sums: money(list.map(o => [o.s.cur, o.cents])), rows: list.slice(0, most).map(o => ({ ...dueRow(all, o), on: o.s.on })) };
  }
  // The number beside the tab: how many payouts are overdue. null while they are still being read
  async function count(me) { const r = await late(me, { most: 0 }); return r && r.n; }

  // Each payout that is overdue, for the tasks that ask for them (7930782.tasks.js)
  async function lates(me, wait) {
    const at = await ids(), all = at && await read(me, at, { wait, action: READS }); if (!all || !all.any) return all === null ? null : { today: '', channels: [], each: [] };
    const from = overdue(), ch = name => all.ids.by.get(low(line(name))) || 0; return { today: dayOf(all.today), channels: [...all.ids.by.values()], each: lateOnes(await overview(all)).map(o => ({ h: o.s.h, code: o.s.code, t: o.s.l.t, ch: ch(o.s.name), cents: o.cents, cur: o.s.cur, by: dayOf(o.by), since: zones.startOf(dayOf(all.today - o.late + from), all.zones.get(o.s.on) || 'UTC'), spaces: o.s.l.spaces, ...(o.s.terms.some(t => t.booked) ? { booked: true } : {}) })) };      // (booked: its guest pays as they book)
  }
  const chase = require('./7930782.tasks')({ q, pool, pub, tasks, born, spaces, lates, ...asking, log });

  /* GET /api/reconciliation/owed ?stay= | ?listing=: what is still to come of one reservation, or of the reservations of one listing (of a building, those of every unit of it), for their windows. `none`: it is not theirs to
     read, or nobody is to pay the host for it */
  async function owes(me, f = {}) {
    signedIn(me); const at = await ids(), all = at && await read(me, at, { wait: 20000, action: READS }); if (!all || !all.any) return { ok: true, none: true };
    if (f.stay) { const s = all.stays.find(x => low(x.h) === low(f.stay)), o = s && B.stands(s, all.today, overdue()); return s ? { ok: true, stay: { ...(o ? dueRow(all, o) : { ...stayRow(all, s), stand: s.is === 'never' ? 'never' : 'paid' }), rule: ruleOf(all, s) } } : { ok: true, none: true }; }
    const its = all.stays.filter(s => B.of(s, low(f.listing))); if (!its.length) return { ok: true, none: true };
    const { board: b } = await overview({ ...all, stays: its }); return { ok: true, listing: { h: line(f.listing).replace(/^@/, ''), when: b.when, before: b.before.n, days: usual(all) } };
  }
  // the rule that says when a stay is paid, or that it is not
  const ruled = (all, s) => all.rules.find(r => (s.is === 'never' ? r.h === s.never.rule : s.terms.some(t => t.rule === r.h))), titled = (all, h) => { const r = all.rules.find(x => x.h === h); return r && { h: r.h, title: r.title }; }, ruleOf = (all, s) => { const r = ruled(all, s); return r && titled(all, r.h); };
  // ...and what the fields it asks for say of the stay: [{ name, says }]
  async function asksOf(all, s) { const r = ruled(all, s), its = r ? r.when.filter(c => c.says !== undefined) : []; if (!its.length) return undefined; const names = new Map((await mench.entities(q, { id: its.map(c => N(c.key.slice(6))) }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u.name])); return its.map(c => ({ name: names.get(N(c.key.slice(6))) || '', says: (s.says || {})[c.key] || '' })); }

  /** For Cash Flow (apps/12779729.js): what is still to come of the reservations the overview opens on, each part of it by itself with the day it should be there by (`pieces`: [{ s: its stay, cents, day, late }], apps/7930782.board.js), and what it is read from: every stay that is looked at (`read`),
      whether one brings its homeowner anything (`counts`), its parts as they were on the day it was booked (`anew`), what one of a currency is worth in US dollars, and how many days back it looks (`days`). null while it is still being read; `any` is false for whoever may not see it, or has none @param {any} me @param {number} [wait] */
  async function ahead(me, wait) {
    const at = !me || me.viaKey ? null : await ids(), all = at && await read(me, at, { wait, action: READS }); if (!at || !all || !all.any) return all || (at ? null : { any: false }); const seen = await overview(all);
    return { ...all, pieces: seen.its.flatMap(o => B.pieces(o.s, all.today, overdue()).map(x => ({ s: o.s, ...x }))), counts: s => !s.l.off && !B.lost(s) && !B.never(s, all.today), anew: s => B.pieces({ ...s, paid: 0, back: 0, is: 'open', state: null, wait: undefined }, s.b, overdue()), worth: seen.worth, days: usual(all) };
  }

  /** What became of the payouts of the stays that begin in some days, for Monthly Report (apps/7966592.js): { n, cur, due: all of it, when: what is overdue, due and not due yet (overview), there: what is paid, mixed: it is of several currencies, lacks }, of the listings `fits` says. Neither one nothing is to come of is among them, nor
      one that began before the first day somebody said. null while it is still being read, or where there is none @param {any} me @param {{ from: string, to: string, fits?: (listing: number) => boolean }} which */
  async function stood(me, { from, to, fits = () => true }) {
    const at = !me || me.viaKey ? null : await ids(), all = at && await read(me, at, { wait: 5000, action: READS }); if (!all || !all.any) return null; const its = all.stays.filter(s => !B.lost(s) && s.a >= all.own && fits(s.on)), seen = await overview({ ...all, stays: its }, { from, to }), none = new Set(seen.none.map(o => o.s)), mine = its.filter(s => !s.l.off && seen.on(s) && !none.has(s)); if (!mine.length) return null;
    const due = Math.round(sum(mine, s => s.due * seen.rate(s.cur))), { when, left, cur, lacks } = seen.board; return { n: mine.length, cur, due, when, there: Math.max(0, due - left.sum), mixed: new Set(mine.map(s => s.cur)).size > 1 || undefined, lacks };
  }

  // what was so on an earlier day: the chart, what changed since somebody last looked, and how long each channel took
  const then = THEN({ q, pub, born, portfolio, overview, over: OVER, termed: s => termed(s), overdue, dayIn, newRow, change, writes, read: async me => { signedIn(me); const at = await ids(); return at && read(me, at, { wait: 20000, action: READS }); } });

  /** Which stays these payments were for, each by the number its service gave it: Map(number → [{ h, code, t: its home, a, z }]), for what asks about one (apps/20326.disputes.js): those it is matched to, or else those it names @param {any} me @param {string[]} numbers */
  async function paidFor(me, numbers) {
    const at = numbers.length ? await ids() : null, all = at && await read(me, at, { wait: 60000 }), want = new Set(numbers), out = new Map(); if (!all || !all.any) return out;
    for (const p of all.pays) if (p.tid && want.has(p.tid)) { const its = (p.stays.length ? p.stays : p.names).map(id => all.S.get(id)).filter(Boolean); if (its.length) out.set(p.tid, its.map(s => ({ h: s.h, code: s.code, t: s.l.t, a: dayOf(s.a), z: dayOf(s.z) }))); } return out;
  }

  const NOT_YET = () => Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment");
  const whole = async (me, action) => { signedIn(me); const at = await ids(), all = at && await read(me, at, { wait: 60000, action }); if (!all) throw new pub.Say(NOT_YET()); if (!all.any) throw new pub.Refuse(Sx('SayWhatYourListingsWerePaidIsShownToWhoeverMade9g8f', "What your {listings} were paid is shown to whoever made the {connection} that brings them in, to whoever runs {a space} it is shared with, and to {members} who were given that")); return { at, all }; };
  const stayAt = (all, h) => { const s = all.stays.find(x => low(x.h) === low(h)); if (!s) throw new pub.Refuse(Sx('SayThatIsNotAReservationYouCanReconcile', "That is not {a reservation} you can reconcile")); return s; }, payAt = (all, h) => { const p = all.pays.find(x => low(x.h) === low(h)); if (!p) throw new pub.Refuse(Sx('SayThatIsNotATransactionOfAnAccountYouConnected', "That is not a transaction of an account you connected")); return p; };
  const near$ = (all, x) => ({ apart: all.apart, curs: curs(all), most: SAYS.most, late: SAYS.late, early: SAYS.early, first: SAYS.offers, ...x });

  /* GET /api/reconciliation/one?stay= | ?pay=: one of them, with what it is matched to, or what may be its other half. &q= looks among all of them instead */
  async function one(me, f = {}) {
    const { all } = await whole(me, READS), reads = !all.sets || undefined, has = words(f.q), { S, P } = all, open = all.pays.filter(p => p.state === 'open' || p.state === 'part'), kept = curs(all), alike = (p, s) => { const cur = p.cur || kept.get(p.acct); return !cur || !s.cur || cur === s.cur; };
    if (f.pay) {
      const p = payAt(all, f.pay), left = all.stays.filter(s => s.is !== 'done' && !s.state && alike(p, s)), its = has.length ? left.filter(s => (h => has.every(w => h.includes(w)))(low([s.code, s.l.t, s.name, dayOf(s.a), (s.due / 100).toFixed(2)].join(' ')))) : left.filter(s => (!p.who || s.ch === p.who) && s.sent <= p.day + SAYS.early && s.sent >= p.day - SAYS.late);
      return { ok: true, reads, pay: { ...payRow(all, p), details: p.details, tid: p.tid, conn: p.conn && p.conn.name }, stays: p.stays.map(id => stayRow(all, S.get(id))), offers: reads || p.state === 'done' || has.length ? [] : M.uses(p, near$(all, { stays: left })).map(o => ({ stays: o.stays.map(s => stayRow(all, s)), off: o.off, late: o.late, why: o.why })),
        rows: reads || p.state === 'aside' ? [] : its.sort((a, b) => Math.abs(p.day - a.sent) - Math.abs(p.day - b.sent) || a.id - b.id).slice(0, SAYS.rows).map(s => stayRow(all, s)) };
    }
    const s = stayAt(all, f.stay), far = p => Math.abs(s.due - p.cents) / s.due + Math.abs(p.day - (s.by ?? s.z)) / SAYS.late, found = has.length ? open.filter(p => alike(p, s) && (h => has.every(w => h.includes(w)))(low([p.text, p.details, p.acct, p.date, (p.cents / 100).toFixed(2)].join(' ')))).sort((a, b) => far(a) - far(b)).slice(0, SAYS.offers * 2).map(p => ({ pays: [p], stays: [s], off: s.due - p.cents, late: 0, why: 'asked' })) : s.is === 'done' ? [] : (own => M.offers(own, near$(all, { stays: [own, ...all.stays.filter(x => x !== s && x.is !== 'done' && !x.state)], pays: all.pays.filter(p => p.state === 'open') })))({ ...s, got: s.state ? s.state.came : 0 });
    return { ok: true, reads, ways: [...all.ways], stay: { ...stayRow(all, s), fee: s.fee, got: s.paid - s.back, rule: ruleOf(all, s), still: s.still ? titled(all, s.still) : undefined, asks: await asksOf(all, s), notes: s.notes.map(noteRow) }, today: dayOf(all.today), pays: s.state ? s.state.pays.map(id => ({ ...payRow(all, P.get(id)), how: (all.ties.find(t => t.pay === id && t.stay === s.id) || {}).how || '' })) : [], with: s.state ? s.state.with.map(id => stayRow(all, S.get(id))) : [],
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
     { do: 'settle', stays: [], note }, { do: 'unsettle', stays: [] }     settled without a transaction, for one reason, and not
     { do: 'aside', pay, note }, { do: 'back', pay }   for no reservation, and back among the others
     { do: 'note', stays: [], words, until }           what was done about these payouts, and by which day they are to come, where somebody named one (apps/7930782.notes.js)
     { do: 'file', name, rows, map, space, yes }       what came in by a file they dropped: which column is which, what it comes to, and with `yes` brought in and matched (apps/7930782.file.js)
     { do: 'give', rule, days }                        a rule gives its channel so many days from then on (apps/7930782.then.js)
     { do: 'since', value }                            from which day on stays are reconciled; empty: from the first day there is money for */
  async function act(site, me, body = {}) {
    signedIn(me); const many = v => [].concat(v ?? []).slice(0, 200), note = line(body.note).slice(0, TYPED.note);
    if (body.do === 'match') { if (!working.has(me.id) && !asks(me.id)) throw new pub.Say(Sx('SayTheyWereMatchedAMomentAgoTryAgainLater1bss', "They were matched a moment ago. Try again later")); const r = await matchAll(site, me); return { ok: true, ...r }; }
    const { at, all } = await whole(me), marked = (map, id) => (map.has(id) ? [{ replaces: map.get(id).id }] : []);
    if (body.do === 'tie') {
      const pays = many(body.pays).map(h => payAt(all, h)), stays = many(body.stays).map(h => stayAt(all, h)); if (!pays.length || !stays.length) throw new pub.Say(Sx('SayChooseWhatBelongsTogetherFirst', "Choose what belongs together first"));
      const kept = curs(all), cur = p => p.cur || kept.get(p.acct), odd = pays.find(p => stays.some(s => cur(p) && s.cur && cur(p) !== s.cur)); if (odd) throw new pub.Say(Sx('SayThatTransactionIsInAndTheReservationIn4e8p', "That transaction is in {}, and the {reservation} in {}", cur(odd), stays.find(s => s.cur !== cur(odd)).cur));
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
    if (body.do === 'settle' || body.do === 'unsettle') {
      const on = body.do === 'settle', stays = many(body.stays).map(h => stayAt(all, h)); if (!stays.length) throw new pub.Say(Sx('SayTickAReservationFirst', "Tick {a reservation} first")); if (on && !note) throw new pub.Say(Sx('SaySayHowItWasSettled', "Say how it was settled"));
      await write(site, me, stays.flatMap(s => [...marked(all.settled, s.id), ...(on ? [{ a: at.settled, b: s.id, v: note }] : [])])); return { ok: true, stays: stays.length };
    }
    if (body.do === 'file') { const r = await file(site, me, all, await spaces.now(), body); return body.yes ? { ...r, stays: (await matchAll(site, me)).stays } : r; }
    if (body.do === 'give') return then.give(site, me, all, body);
    if (body.do === 'note') return notes.put(site, me, many(body.stays).map(h => stayAt(all, h)), { words: body.words, until: body.until, today: dayOf(all.today) });
    if (body.do === 'aside' || body.do === 'back') { const p = payAt(all, body.pay), on = body.do === 'aside'; if (on && p.stays.length) throw new pub.Say(Sx('SayItIsMatchedToAReservationTakeThemApartFirst1q9s', "It is matched to {a reservation}. Take them apart first")); await write(site, me, [...marked(all.aside, p.id), ...(on ? [{ a: at.aside, b: p.id, v: note || '-' }] : [])]); return { ok: true }; }
    if (body.do === 'since') {
      const v = String(body.value ?? '').trim(); if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(dayNo(v)))) throw new pub.Say(Sx('SayThatIsNotADay', "That is not a day")); const conns = [...new Set([...all.conns.values()].flat())];
      const had = conns.length ? await mench.links(q, { entity_in: at.since, entity_out: conns, entity_type: INCLUDE, alone: true }, 'id', 'id') : [];
      await write(site, me, [...had.map(r => ({ replaces: N(r.id) })), ...(v ? conns.map(id => ({ a: at.since, b: id, v })) : [])]); return { ok: true };
    }
    throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
  }
  return { OVER, page, count, late, owes, stood, ahead, direct, course: then.course, changes: then.changes, took: then.took, one, act, matchAll, lates, paidFor, loopRun: chase.loopRun };
};
