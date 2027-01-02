// App 12779729 on mench.com: Cash Flow (@CashFlow): what comes in and what goes out, week by week, and what is left after each. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing of it is kept: it is worked out each time it is opened, from what other apps hold.

     payouts      what is still to come of the reservations of Payout Monitor, each on the last day its payout rule gives it, or the day somebody wrote down that it comes (ahead, apps/7930782.js). What is overdue is in no week: nobody knows
                  when it comes, so it is told by itself
     kept         what the channel of such a payout keeps of it, where the payout its PMS says still holds that: of a payout that is still to come, and of one that is likely (keeps, apps/7930782.js). A channel that takes its part first keeps nothing of it
     likely       what is not booked yet: the bookings of the last weeks once more, each as long after today as it was before it, with what it brought in and what its homeowner got of it. A guess, which ?booked=1 leaves out
     rent, hydro  what each home that is rented from a landlord costs a month, as Arbitrage has it (costs, apps/7816010.js): each bill is the amount of its month, so a rent that changes in March is the new one from March on
     homeowners   what their homeowners get of the stays that began in a month, as the PMS says it, paid in the month after: of every home that is not rented. Of the stays that ended in it, where the rule that says their day references @HomeownersArePaidByCheckOut
     payroll      what the payrolls still to be paid come to, on their pay days (ahead, apps/7687070.js). One whose days are not over is told from the last ones
     the check    how close the guess was: of each of the last weeks, what would have been said of it so many days before it began, and what it came to (checked, 12779729.weeks.js). Read from the stays as they stand, and nothing of it is kept
     planned      what somebody planned besides: an intent that says @PlannedAmount, above 0 for what comes in and below for what goes out, and @PlannedOn, its first day, with one of the entities under @PlannedEvery where it comes again

   What of these is added and what is taken away is said on Mench by #WorkOutWhatAWeekLeaves (sums.js): the page shows each part of that line, and knows no sum of its own.

   A week begins on the weekday the calendar of whoever looks begins one with (apps/44349.js), so two members may see other weeks, and the same sums over all of them.

   On which day of a month rent and homeowners are paid is said by a rule, an intent that references @BillDays (apps/7949897.rules.js): one for everybody, and one of a space, which comes before it for the homes of that space.

   What is in the bank is a link from @CashInTheBank to the space all of it is of, or to whoever said it, its number the currency. It stands under @PrivateValues, so that nothing but this page shows it. It is what is there once everything of
   the day it was said on is paid: said today, the weeks begin tomorrow. What fell due since an earlier day is told (`since`), so that somebody says it again.

   Who: whoever reads Payout Monitor. What is in the bank is told to whoever runs the space it is of, and to nobody else (`shut`); what is planned is read by whoever runs its space (@PlannedAmount stands under @OnlyWhoRunsTheSpace); and
   they alone change any of it. */
const mench = require('../interactions'), together = require('../together'), spaces$ = require('../spaces'), rules = require('./7949897.rules'), zones = require('../zones'), { dayNo, dayOf } = require('./7930787.pace'), { amountOf } = require('./7816010'), W = require('./12779729.weeks');
const { MENTION, INCLUDE, INCLUDES_ANY } = require('../ids'), MENU = require('./12779729.menus'), skills = require('../skills');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, low = s => String(s ?? '').trim().toLowerCase().replace(/^@/, ''), sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; }, group = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); m.set(k, [...(m.get(k) || []), x]); } return [...m]; }, cents = v => Math.round(v * 100);
const SAYS = require('../numbers')({ weeks: 'WeeksOfCashFlow', payrolls: 'PayrollsAGuessIsOf', title: 'CharactersInAValue', amount: 'LargestPlannedAmount', known: 'DaysBeforeBookingsAreGuessed', at: 'DaysAheadAGuessIsCheckedAt', back: 'WeeksAGuessIsCheckedFor' });
const BORN = { bank: 'CashInTheBank', amount: 'PlannedAmount', on: 'PlannedOn', days: 'BillDays', rent: 'RentIsPaidOn', owners: 'HomeownersArePaidOn', byOut: 'HomeownersArePaidByCheckOut' }, EVERY = Object.fromEntries(Object.entries(MENU.PlannedEvery).filter(([k]) => k !== 'once' && k !== '_'));
// the numbers the line of #WorkOutWhatAWeekLeaves knows, by what the code calls each
const HOW = 'WorkOutWhatAWeekLeaves', LEFT = 'LeftOfAWeek', TERMS = { payouts: 'PayoutsOfAWeek', fees: 'UpcomingAmountsChannelCommission', likely: 'LikelyPayouts', rent: 'DirectRentalRent', hydro: 'DirectRentalHydro', owners: 'UpcomingAmountsHomeownerPayout', shares: 'LikelyHomeownerPayout', payroll: 'Payroll', planned: 'PlannedAmount' };
const sums = skills.reads({ [HOW]: { sums: { [LEFT]: Object.values(TERMS).join(', ') } } }), named = v => Object.fromEntries(Object.entries(TERMS).map(([k, h]) => [h, v[k] || 0]));
const works = v => { const n = named(Object.fromEntries(Object.entries(v).map(([k, c]) => [k, c / 100]))); return { left: cents(sums.sum(HOW, LEFT, n) ?? 0), parts: sums.parts(HOW, LEFT, n).map(p => cents(p.value || 0)) }; };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The words of something planned. Pure: everything by its handle @param {{ title: string, amount: string, cur?: string, on: string, every?: string, to: string, fields: { amount: string, on: string } }} w */
const written = ({ title, amount, cur = '', on, every = '', to, fields }) => [title, '', '@' + fields.amount + ' ' + amount, ...(cur ? ['@' + cur] : []), '@' + fields.on + ' ' + on, ...(every ? ['@' + every] : []), ';@' + to].join('\n');

/* `payouts`, `rents`, `payroll`: those three apps; `rates`: what each currency is worth (apps/7970176.js); `currencies()`: those there are, { id, handle, name, code }; `readable(id)`: in SQL, whether the member of this number may read the
   intent `p`; `write(site, me, text)` and `remove(site, me, id, how)`: an intent, written and taken back as this member; `change`: one line of one, changed (apps/4592.js); `byWhom()`: whose rules hold for everybody; `weekStart(me)`: the weekday the week of a member begins with, 0 for a Sunday, as their calendar has it (apps/44349.js) */
module.exports = ({ q, pool, pub, born, payouts, rents, payroll, rates, currencies, readable, write, remove, change, byWhom, weekStart = async () => 1, spaces = spaces$, log = () => {} }) => {
  const Say = text => new pub.Say(text);
  const ids = async () => { const all = [...Object.values(BORN), ...Object.values(EVERY)], at = await born.idsOf(q, all), of = h => N(at[low(h)]) || 0, out = { ...Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, of(h)])), every: new Map(Object.entries(EVERY).map(([k, h]) => [of(h), k]).filter(x => x[0])) }; return out.amount && out.on && out.days ? out : null; };
  const does = at => new Map([[at.rent, 'rent'], [at.owners, 'owners'], ...(at.byOut ? [[at.byOut, 'byout']] : [])]);      // what a rule of @BillDays can say
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };

  // on which day of a month a bill of a home is paid: by the nearest of its spaces that says so, else by what holds for everybody. { day, h: the rule that says it, out: it has homeowners paid by the day a stay ended, and not by the one it began }, null where none does
  const daysBy = said => { const by = new Map(); for (const r of said) for (const id of r.spaces.length ? r.spaces : [0]) by.set(id, [r, ...(by.get(id) || [])]); return (key, list) => { for (const id of [...list, 0]) for (const r of by.get(id) || []) { const d = r.does.find(x => x.key === key && x.to >= 1 && x.to <= 31); if (d) return { day: d.to, h: r.h, ...(key === 'owners' && r.does.some(x => x.key === 'byout') ? { out: true } : {}) }; } return null; }; };
  // what somebody planned, as far as this member reads it: [{ h, title, cents, cur, on, every, space }], the soonest first
  async function planned(me, at, money) {
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: at.amount, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: readable(me.id) }, `DISTINCT p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title`, 'p.id'); if (!rows.length) return []; await pub.titled(q, rows);
    const held = await spaces.now(), out = new Map(rows.map(r => [N(r.id), { h: r.hashtag, title: r.title || '#' + r.hashtag, cents: 0, cur: '', on: '', every: 'once', space: undefined }]));
    for (const l of await mench.links(q, { intent_in: [...out.keys()], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.entity_type AS type, l.value', 'l.id')) {
      const x = out.get(N(l.intent_in)), u = N(l.entity_in), v = String(l.value ?? '').trim(), s = N(l.type) === INCLUDES_ANY && held.byId.get(u); if (s) x.space = { h: s.handle, name: s.name || s.handle }; if (N(l.type) !== MENTION) continue;
      if (u === at.amount) { const n = amountOf(v.replace(/^[-−]/, '')); x.cents = n ? cents(n) * (/^[-−]/.test(v) ? -1 : 1) : 0; } else if (u === at.on && DAY.test(v)) x.on = v; else if (at.every.has(u)) x.every = at.every.get(u); else if (money.has(u)) x.cur = money.get(u).code;
    }
    return [...out.values()].filter(x => x.cents && x.on).sort((a, b) => a.on.localeCompare(b.on) || a.title.localeCompare(b.title));
  }
  /* Of whom what is in the bank is said: the nearest space that every one of these homes is of, else whoever looks; and the spaces what is planned can be kept to, which are those of them this member runs */
  async function homeOf(me, listings) {
    const held = await spaces.now(), runs = (await spaces.of(me)).runs, lists = listings.filter(l => !l.off).map(l => l.spaces || []), all = lists.length ? lists[0].filter(id => lists.every(x => x.includes(id))) : [], at = all.map(id => held.byId.get(id)).find(Boolean), mine = [...new Set(lists.flat())].filter(id => runs.has(id)).map(id => held.byId.get(id)).filter(Boolean);
    return { id: at ? N(at.id) : N(me.id), h: at ? at.handle : me.handle, name: at ? at.name || at.handle : '', space: !!at, runs: !at || runs.has(N(at.id)), spaces: mine.map(s => ({ h: s.handle, name: s.name || s.handle })).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  // what was said to be in the bank: Map(currency → { cents, at: when })
  async function bankOf(at, home, money) {
    const out = new Map(), rows = at.bank ? await mench.links(q, { entity_in: at.bank, entity_out: home, entity_type: INCLUDE, alone: true }, 'l.id, l.num, l.value', 'l.id') : [], when = new Map((rows.length ? await mench.interactions(q, { id: rows.map(l => N(l.id)) }, 'c.id, c.time') : []).map(r => [N(r.id), r.time]));
    for (const l of rows) { const c = money.get(N(l.num)), v = amountOf(String(l.value).replace(/^[-−]/, '')); if (c && v !== null && v !== undefined) out.set(c.code, { id: N(l.id), cents: cents(v) * (/^[-−]/.test(l.value) ? -1 : 1), at: new Date(when.get(N(l.id))).toISOString() }); } return out;
  }

  // everything that comes in or goes out in these weeks, each a move (12779729.weeks.js) with what it is of; null while the reservations are still being read. `booked`: nothing of what is not booked yet
  async function read(me, at, wait, booked = false) {
    const [got, homes] = await Promise.all([payouts.ahead(me, wait), rents.costs(me, wait)]); if (!got || !homes) return null; if (!got.any) return { any: false, none: got.none };
    const { today } = got, money = new Map((await currencies()).map(c => [N(c.id), c])), home = await homeOf(me, got.listings), bank = home.runs ? await bankOf(at, home.id, money) : new Map(), zone = [...got.zones.values()][0] || 'UTC', told = Math.max(0, ...[...bank.values()].map(b => dayNo(zones.dayIn(zone, new Date(b.at).getTime()))));
    const first = told === today ? today + 1 : today, begins = await weekStart(me).catch(() => 1), weeks = W.weeksFrom(first, SAYS.weeks, begins), end = weeks[weeks.length - 1].to, said = await rules.read(q, { of: at.days, when: new Map(), does: does(at), by: await byWhom(), spaces }), dayFor = daysBy(said), byId = new Map(got.listings.map(l => [l.id, l]));
    const spacesOf = list => [...new Set(list.flatMap(id => (byId.get(id) || { spaces: [] }).spaces || []))], rented = new Set(homes.flatMap(h => h.ids)), over = new Set([...rented].map(id => (byId.get(id) || {}).up).filter(Boolean)), owes = s => got.counts(s) && !rented.has(s.on) && !over.has(s.on), plans = await planned(me, at, money), blank = new Set();
    // the bills that fall on these days: what the landlords get, what the homeowners get of the stays that began in the month before, and what somebody planned. A stay with no owner's share on file counts as nothing, and is counted (`blank`)
    const bills = (a, z) => { const out = [], on = day => day >= a && day <= z;
      for (const h of homes) { const d = !h.off && dayFor('rent', spacesOf(h.ids)); if (d) for (const what of ['rent', 'hydro']) for (const { day, month } of W.monthly(d.day, a, z)) { const v = h.of(what, month); if (v) out.push({ what, day, cents: cents(v), cur: h.cur || (byId.get(h.ids[0]) || {}).cur || '', home: h }); } }
      for (const s of got.stays) { const d = owes(s) && dayFor('owners', spacesOf([s.on])), day = d && W.monthAfter(d.out && s.z ? s.z : s.a, d.day); if (day && on(day)) { if (s.owner > 0) out.push({ what: 'owners', day, cents: s.owner, cur: s.cur, s }); else if (s.owner === null) blank.add(s.id); } }
      for (const x of plans) for (const day of W.falls({ on: dayNo(x.on), every: x.every }, a, z)) out.push({ what: 'planned', day, cents: x.cents, cur: x.cur, x }); return out; };
    const since = told && told < today ? bills(told + 1, today - 1).filter(m => m.what !== 'planned' || m.cents < 0) : []; blank.clear(); const moves = bills(first, end), late = got.pieces.filter(p => p.late);
    // what the channel of a stay keeps of a part of its payout: as much of it as it keeps of the whole (`keeps`, apps/7930782.js)
    const kept = (p, s) => (s.keeps > 0 && s.due > 0 ? Math.round(p.cents * s.keeps / s.due) : 0), comes = (what, p, s, day) => { moves.push({ what, day, cents: p.cents, cur: s.cur, s }); if (kept(p, s)) moves.push({ what: 'fees', day, cents: kept(p, s), cur: s.cur, s }); };
    for (const p of got.pieces) if (!p.late && p.day <= end) comes('payouts', p, p.s, Math.max(first, p.day));
    for (const p of await payroll.ahead(me, dayOf(end), SAYS.payrolls)) for (const [cur, v] of Object.entries(p.net)) if (v > 0) moves.push({ what: 'payroll', day: Math.max(first, dayNo(p.pay)), cents: cents(v), cur, p });
    // what is likely to be booked: so many days of bookings as there are weeks here, or as there are since counting began, over and over until the last of these weeks
    const span = Math.min(7 * SAYS.weeks, got.own ? today - got.own + 1 : Infinity), guess = !booked && span >= SAYS.known ? span : 0;
    if (guess) for (const s of got.stays) if (got.counts(s) && s.b > today - span && s.b <= today) for (let by = span; s.b + by <= end; by += span) {
      for (const p of got.anew(s)) if (p.day + by >= first && p.day + by <= end) comes('likely', p, s, p.day + by);
      const d = owes(s) && s.owner > 0 && dayFor('owners', spacesOf([s.on])), day = d && W.monthAfter((d.out && s.z ? s.z : s.a) + by, d.day); if (day && day >= first && day <= end) moves.push({ what: 'shares', day, cents: s.owner, cur: s.cur, s });
    }
    const near = home.space ? [home.id, ...spaces.above(await spaces.now(), home.id)] : [];
    return { any: true, today, weeks, moves, late, plans, home, money, begins, own: got.own, counted: got.stays.filter(got.counts), anew: got.anew, blank: blank.size, unsaid: homes.filter(h => !h.off && !h.rent).length, days: { rent: dayFor('rent', near), owners: dayFor('owners', near) }, back: got.days, bank, since, told, guess, shut: !home.runs || undefined, sets: got.sets && home.runs, worth: await rates.of([...new Set([...moves, ...since, ...late.map(p => p.s)].map(m => m.cur).filter(Boolean))]) };
  }

  /* GET /api/cashflow: the weeks, with what each part of them is made of. ?cur=CAD: what is in that currency alone; without it all of it, in the one most of it is in, at the average market rate of the day. ?booked=1: only what is booked already. `past`: how close the guess was, { days: how long before a week its guess is taken, weeks: [{ from, to, guessed, booked: what of that was booked by then, came }] } */
  async function page(me, f = {}, wait) {
    signedIn(me); const at = await ids(); if (!at) return { ok: true, ready: false };
    const all = await read(me, at, wait, !!f.booked); if (!all) return { ok: true, ready: true, loading: true }; if (!all.any) return { ok: true, ready: true, may: false, none: all.none };
    const worth = c => (all.worth.get(c) || {}).worth || 0, curs = group([...all.moves, ...all.late.map(p => ({ cents: p.cents, cur: p.s.cur }))].filter(m => m.cur), m => m.cur).map(([code, its]) => ({ code, sum: sum(its, m => Math.abs(m.cents)) * (worth(code) || 1) })).sort((a, b) => b.sum - a.sum).map(c => c.code), only = curs.find(c => low(c) === low(f.cur)) || '', cur = only || curs[0] || 'CAD';
    const rate = c => (c === cur ? 1 : only ? 0 : worth(c) && worth(cur) ? worth(c) / worth(cur) : 0), its = all.moves.filter(m => !only || m.cur === only), late = all.late.filter(p => !only || p.s.cur === only), held = [...all.bank].filter(([c]) => !only || c === only), bank = held.length ? Math.round(sum(held, ([c, b]) => b.cents * rate(c))) : undefined;
    const weeks = W.flow(its, all.weeks, { terms: Object.keys(TERMS), rate, works, bank }), total = (list, of = m => m.cents * rate(m.cur)) => Math.round(sum(list, of)), by = (list, key, say) => group(list, key).map(([, x]) => ({ ...say(x[0], x), sum: total(x) })).sort((a, b) => Math.abs(b.sum) - Math.abs(a.sum));
    const channels = l => by(l, m => m.s.name, (m, x) => ({ name: m.s.name, n: new Set(x.map(y => y.s)).size })), owned = l => by(l, m => m.s.on, (m, x) => ({ name: m.s.l.t, h: m.s.l.h, n: x.length }));
    const of = { payouts: channels, fees: channels, likely: channels, rent: l => by(l, m => m.home.h, m => ({ name: m.home.t, h: m.home.h })), hydro: l => by(l, m => m.home.h, m => ({ name: m.home.t, h: m.home.h })), owners: owned, shares: owned,
      payroll: l => by(l, m => m.p.space.handle + m.p.start, m => ({ name: m.p.space.name, space: m.p.space.handle, start: m.p.start, end: m.p.end, guess: m.p.guess })), planned: l => by(l, m => m.x.h + m.day, m => ({ name: m.x.title, intent: m.x.h, day: dayOf(m.day) })) };
    // how close the guess was: what would have been said of each past week so many days before it began, and what it came to (checked, 12779729.weeks.js)
    const past = W.checked(all.counted.filter(s => !only || s.cur === only), { today: all.today, first: all.begins, back: SAYS.back, at: SAYS.at, known: SAYS.known, span: day => Math.min(7 * SAYS.weeks, all.own ? day - all.own + 1 : Infinity), parts: all.anew, rate });
    const line = sums.parts(HOW, LEFT, named(Object.fromEntries(Object.keys(TERMS).map(k => [k, 1])))), keys = line.map(p => Object.keys(TERMS).find(k => low(TERMS[k]) === low(p.of)) || ''), likely = keys.indexOf('likely');
    return { ok: true, ready: true, may: true, sets: all.sets, today: dayOf(all.today), cur, only, curs, lacks: only ? [] : curs.filter(c => !rate(c)), mixed: !only && new Set(its.map(m => m.cur)).size > 1 || undefined,
      weeks: weeks.map((w, i) => { const here = its.filter(m => m.day >= w.from && m.day <= w.to); return { ...w, from: dayOf(w.from), to: dayOf(w.to), days: [i ? w.from - all.today : 0, w.to - all.today], of: keys.map(k => (k ? of[k](here.filter(m => m.what === k)) : [])) }; }), low: W.lowest(weeks),
      sum: { in: sum(weeks, w => w.in), out: sum(weeks, w => w.out), left: sum(weeks, w => w.left), likely: likely < 0 ? undefined : sum(weeks, w => Math.max(0, w.parts[likely])) || undefined }, booked: !!f.booked, guessed: all.guess ? Math.round(all.guess / 7) : undefined, past: { days: SAYS.at, weeks: past.map(x => ({ from: dayOf(x.from), to: dayOf(x.to), guessed: x.booked + x.likely, booked: x.booked, came: x.came })) },
      since: all.since.length ? { day: dayOf(all.told), sum: total(all.since, m => Math.abs(m.cents) * rate(m.cur)) } : undefined, late: { n: new Set(late.map(p => p.s.id)).size, sum: total(late, p => p.cents * rate(p.s.cur)) }, back: String(all.back), how: { says: sums.formula(HOW, LEFT), at: skills.at(HOW), parts: line.map((p, i) => ({ says: p.says, key: keys[i] })) },
      rates: Object.fromEntries(curs.map(c => [c, rate(c)])), bank, shut: all.shut, banks: curs.map(c => ({ cur: c, ...(all.bank.has(c) ? { cents: all.bank.get(c).cents, at: all.bank.get(c).at } : {}) })), days: all.days, home: all.home.space ? { h: all.home.h, name: all.home.name } : undefined, spaces: all.home.spaces, blank: all.blank || undefined, unsaid: all.unsaid || undefined, guess: its.some(m => m.p && m.p.guess) || undefined,
      plans: all.plans.filter(x => !only || x.cur === only).map(x => ({ ...x, next: (d => (d === undefined ? '' : dayOf(d)))(W.falls({ on: dayNo(x.on), every: x.every }, all.today, all.today + 400)[0]) })) };
  }

  /* POST /api/cashflow, for whoever runs the space all of it is of, or for themselves:
     { do: 'bank', amounts: { CAD: '12000' } }                         what is in the bank today, by its currency; an empty one is taken back
     { do: 'plan', title, out, amount, cur, on, every, space }         something planned, kept to a space they run, or to them alone
     { do: 'drop', item }                                              something planned, taken back
     { do: 'days', rent, owners }                                      on which day of a month the landlords and the homeowners are paid */
  async function act(site, me, body = {}) {
    signedIn(me); const at = await ids(); if (!at) throw Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const all = await read(me, at, 20000); if (!all) throw Say(Sx('SayYourReservationsAreStillBeingReadTryAgainInA9yhw', "Your {reservations} are still being read. Try again in a moment")); if (!all.any || !all.sets) throw new pub.Refuse(Sx('SayOnlyWhoeverRunsTheSpaceCanChangeThis', "Only whoever runs the {space} can change this"));
    const signed = v => { const t = String(v ?? '').trim(), n = amountOf(t.replace(/^[-−]/, '')); return n === null || n === undefined ? n : n * (/^[-−]/.test(t) ? -1 : 1); }, called = async list => new Map((await mench.entities(q, { id: list.filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));
    if (body.do === 'bank') {
      const by = new Map([...all.money.values()].map(c => [c.code, c])), list = []; for (const [code, v] of Object.entries(body.amounts || {})) { const c = by.get(String(code).toUpperCase()), n = signed(v), had = c && all.bank.get(c.code); if (!c) throw Say(Sx('SayChooseACurrency', "Choose a currency")); if (n === undefined) throw Say(Sx('SayWriteAnAmountSuchAs3200Or3200506fcu', "Write an amount, such as 3200 or 3,200.50")); if (had || n !== null) list.push({ c, n, had }); }
      // (the same amount said again is said for today: it takes the place of the one before)
      await together(pool, async run => { for (const { c, n, had } of list) { if (n === null) await mench.takeBack(run, site.id, me.id, [had.id]); else await mench.write(run, site.id, me.id, INCLUDE, { entity_in: at.bank, entity_out: all.home.id, num: N(c.id), value: n.toFixed(2), ...(had ? { replaces: had.id } : {}) }); } }); return { ok: true };
    }
    if (body.do === 'plan') {
      const title = String(body.title ?? '').replace(/\s+/g, ' ').trim(), n = signed(body.amount), on = String(body.on ?? ''), every = EVERY[body.every], to = body.space ? all.home.spaces.find(s => low(s.h) === low(body.space)) : null, cur = [...all.money.values()].find(c => c.code === String(body.cur || '').toUpperCase());
      if (!title) throw Say(Sx('SaySayWhatItIs', "Say what it is")); if (title.length > SAYS.title) throw Say(Sx('SayThatIsTooLong', "That is too long")); if (!n || Math.abs(n) > SAYS.amount) throw Say(Sx('SayWriteAnAmountSuchAs3200Or3200506fcu', "Write an amount, such as 3200 or 3,200.50")); if (!DAY.test(on) || isNaN(dayNo(on))) throw Say(Sx('SayChooseADay', "Choose a day")); if (!cur) throw Say(Sx('SayChooseACurrency', "Choose a currency"));
      if (body.space && !to) throw new pub.Refuse(Sx('SayYouDoNotRunThatSpace', "You do not run that {space}")); const k = every ? N((await born.idsOf(q, [every]))[low(every)]) : 0, by = await called([at.amount, at.on, k]);
      const done = await write(site, me, written({ title, amount: ((body.out ? -1 : 1) * Math.abs(n)).toFixed(2), cur: cur.handle, on, every: k ? by.get(k) : '', to: to ? to.h : me.handle, fields: { amount: by.get(at.amount), on: by.get(at.on) } })); return { ok: true, intent: done && done.hashtag };
    }
    if (body.do === 'drop') { const x = all.plans.find(p => low(p.h) === low(String(body.item || '').replace(/^#/, ''))); if (!x) throw Say(Sx('SayThatIsNotHereAnyMore', "That is not here any more")); const [row] = await mench.intents(q, { named: x.h }, 'id'); await remove(site, me, String(row.id), { confirm: '#' + x.h }); return { ok: true }; }
    if (body.do === 'days') {
      const given = ['rent', 'owners'].filter(k => String(body[k] ?? '').trim()).map(k => [k, Math.round(N(body[k]))]), by = await called([at.days, at.rent, at.owners]); if (given.some(([, d]) => !(d >= 1 && d <= 31))) throw Say(Sx('SayADayOfAMonthIsANumberFrom1To310ulh', "A day of a month is a number from 1 to 31"));
      const said = (await rules.read(q, { of: at.days, when: new Map(), does: does(at), by: await byWhom(), spaces })).filter(r => (all.home.space ? r.spaces.includes(all.home.id) : false)).pop();      // (the rule of this space, where it has one)
      const news = given.filter(([k, d]) => (all.days[k] || {}).day !== d); if (!news.length) return { ok: true }; if (!all.home.space) throw Say(Sx('SayYourHomesAreInNoSpaceThatCouldSayIt', "Your homes are in no {space} that could say it"));
      if (said) for (const [k, d] of news) { const was = (said.does.find(x => x.key === k) || {}).to, r = await change(site, me, { intent: said.h, field: by.get(at[k]), ...(was === undefined ? { adds: true } : { was: String(was) }), value: String(d) }); if (!r || r.ok === false) throw Say((r && r.error) || Sx('SayNothingWasChanged', "Nothing was changed")); }
      else { const all$ = ['rent', 'owners'].map(k => [k, (given.find(x => x[0] === k) || [])[1] || (all.days[k] || {}).day]).filter(x => x[1]), { name } = all.home; await write(site, me, [Sx('SayKnowWhenPaysItsBills9hrm', "Know when {} pays its bills", name), '', ...all$.map(([k, d]) => '@' + by.get(at[k]) + ' ' + d), '@' + by.get(at.days), ';@' + all.home.h].join('\n')); }
      log('[cashflow] member ' + me.id + ' said when bills are paid: ' + news.map(x => x.join(' ')).join(', ')); return { ok: true };
    }
    throw Say(Sx('SayUnknownAction', "Unknown action"));
  }
  return { page, act };
};
Object.assign(module.exports, { written, TERMS, HOW, LEFT });
