// App 7930787 on mench.com: Pace Report (@PaceReport): how fast the nights of each home are filling, and what to change. A tab of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A line is what is priced together: a home a pricing tool holds, or the units of a multi-unit that have one price between them. What a line is measured by is in apps/7930787.pace.js.
   All of it is read from Mench as it is asked for: every booking there ever was with the day it was made and the day it was called off, the nights a calendar is closed, the prices the
   pricing tool holds, what it said of the market, and the goal.

   On Mench, each an Include link:

     @PaceGoal -> a listing, or -> a connection         how many of 100 nights are to be booked: of one listing, of every listing the connection brought in. Where nobody says it, the number
                                                        @OccupancyGoal holds
     @PaceMarket30 ... -> a listing                     what the pricing tool said of its market, its value the percent and its number the day it was read (READ). Written when it changed, over the one
                                                        before, so what a market was on any day can be read back. No list or search shows them (@PrivateValues)
     @PaceSetAside -> a listing                         a suggestion somebody does not want for now: its value names the rule (#id), its number the day it comes back

   What it suggests is said by rules, each an intent that references @PaceRules (apps/7949897.rules.js): the measures it asks about are the entities of @PaceMeasures, what it may propose those of @PaceChanges.
   Nothing here changes a price: a change is reviewed and sent through the connection (settings and nights, apps/3900164.js), by an administrator.

   Who: whoever may change the settings of a listing, as in Arbitrage (settable, apps/3900176.js), whoever was given @MayReadEarnings, who changes nothing, and whoever was given @MayChangePrices, in the spaces they are in (rights.js). The market is read by whoever made the connection to the pricing tool, for everybody who reads the listing. */
const mench = require('../interactions');
const { may, somewhere } = require('../rights'), READS = 'MayReadEarnings', PRICES = 'MayChangePrices';
const together = require('../together'), rules = require('./7949897.rules'), often = require('../often'), P = require('./7930787.pace'), MENU = require('./7930787.menus');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const { INCLUDE, REMOVAL } = require('../ids');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, '');
const SAYS = require('../numbers')({ goal: 'OccupancyGoal', aside: 'DaysASuggestionIsSetAside', given: 'DaysAPriceChangeIsGiven', least: 'NightsThatSayAPace', gap: 'NightsAGapHas', shown: 'BookingsShownInPickup', reads: 'MarketReadsAnHour' });
const READ = { next7: 'PaceMarket7', next30: 'PaceMarket30', next90: 'PaceMarket90', last30: 'PaceMarketLast30', rate: 'PaceMarketRate30', atMinimum: 'PaceNightsAtMinimum30' };
const AHEAD = 90, BACK = 30;                                  // the days its calendar goes on, and the days Pickup can look back
const listed = menu => Object.entries(MENU[menu]).filter(([k]) => k !== '_');
const percentOf = v => { const m = /^(\d{1,3})(?:\.\d+)?\s*%?$/.exec(String(v ?? '').trim()); return m && N(m[1]) >= 1 && N(m[1]) <= 100 ? N(m[1]) : null; };
const asDay = no => N(P.dayOf(no).replace(/-/g, ''));         // the day a link holds as its number: 20261227

module.exports = ({ q, pool, pub, pms, portfolio, born, byWhom, log = () => {} }) => {
  async function ids() {
    const at = await born.idsOf(q, ['PaceRules', 'PaceGoal', 'PaceSetAside', ...Object.values(READ), ...listed('PaceMeasures').map(x => x[1]), ...listed('PaceChanges').map(x => x[1])]), of = h => N(at[low(h)]) || 0;
    const out = { rules: of('PaceRules'), goal: of('PaceGoal'), aside: of('PaceSetAside'), read: Object.fromEntries(Object.entries(READ).map(([k, h]) => [k, of(h)])), when: new Map(listed('PaceMeasures').map(([k, h]) => [of(h), k]).filter(x => x[0])), does: new Map(listed('PaceChanges').map(([k, h]) => [of(h), k]).filter(x => x[0])) };
    return out.rules && out.goal && out.aside ? out : null;
  }
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const rulesNow = async at => rules.read(q, { of: at.rules, when: at.when, does: at.does, by: await byWhom() });

  /* What this member looks after, measured: { today, lines, rules, goal, curves }, null while their listings and bookings are still being read.
     A line: { on, t, units, price, goal, is, now, was, ... } (P.measured), `on` the listing it is known and priced by, `leads` the listing whose price it follows, if any */
  async function read(me, at, { day = '', wait, action } = {}) {
    const [got, prices] = await Promise.all([portfolio.paces(me, [at.goal, at.aside, ...Object.values(at.read)].filter(Boolean), { wait, action }), pms.pricesOf(me)]);
    if (!got || got.none || !got.any) return got && { none: !!got.none, any: false, lines: [], rules: [] };
    const today = P.dayNo(/^\d{4}-\d{2}-\d{2}$/.test(day) ? day : [...got.day.values()].sort()[0] || new Date().toISOString()), by = new Map(got.listings.map(l => [l.id, l])), unit = P.unitsOf(got, today);
    // which are priced together: the units of a multi-unit the tool prices, unless a unit has prices of its own that go out
    const alone = l => { const p = prices.get(l.id); return !!p && p.base > 0 && (p.sync !== false || !(prices.get(l.up) || {}).base); }, groups = new Map();
    for (const l of got.listings) if (!l.multi) { const key = l.up && !alone(l) && (prices.get(l.up) || {}).base > 0 ? l.up : l.id; groups.set(key, [...(groups.get(key) || []), l]); }
    const links = kind => { const out = new Map(); for (const l of got.links) if (l.of === kind) out.set(l.listing, [...(out.get(l.listing) || []), l]); return out; }, newest = (map, ids) => ids.flatMap(id => map.get(id) || []).sort((a, b) => b.id - a.id)[0];
    // (`changed`: what was changed of each at its pricing tool from here, the newest first)
    const set = links(at.aside), changed = await pms.pricesChanged(me, got.listings.map(l => l.id)), dayOf = c => (c ? new Date(c.at).toISOString().slice(0, 10) : ''), market = Object.fromEntries(Object.entries(at.read).map(([k, id]) => [k, links(id)])), leads = new Map(got.priced.map(l => [l.b, l.a]));
    const conns = [...new Set([...got.keepers.values()].flat())], every = await goalsOf(at, conns), usual = SAYS.goal, goalOf = goalIn(got, at.goal, every);
    // how early nights sell: by the city where enough were sold there, else over all of them
    const live = l => !l.off && !l.inactive, all = got.listings.filter(l => !l.multi && live(l)).map(l => unit(l.id)), whole = P.curveOf(all, today, SAYS.least), cities = new Map();
    for (const l of got.listings) if (!l.multi && live(l)) cities.set(l.where, [...(cities.get(l.where) || []), unit(l.id)]);
    const curves = new Map([...cities].map(([k, us]) => [k, P.curveOf(us, today, SAYS.least * 3)]).filter(x => x[1])), said = await rulesNow(at), lines = [];
    for (const [key, of] of groups) {
      const on = by.get(key), own = of.map(l => l.id), any = [key, ...own], p = prices.get(key) || own.map(id => prices.get(id)).find(Boolean) || null, mine = of.map(l => unit(l.id)); if (!on) continue;
      if (!mine.some(u => u.stays.length || u.via.length) && !p) continue;      // nothing was ever booked here, and nobody prices it: there is nothing to say
      const { goal, own: itsOwn } = goalOf(any);
      const said$ = {}; let readOn = 0; for (const [k, map] of Object.entries(market)) { const l = newest(map, any); if (l && l.value !== null && l.value !== '') { said$[k] = N(l.value); readOn = Math.max(readOn, N(l.num) || 0); } }
      const price = p && { ...p, sent: p.sent ? P.dayNo(p.sent) : 0 }, curve = curves.get(on.where) || whole, x = P.measured({ units: mine, goal, curve, market: said$, price, gap: SAYS.gap }, today), last = newest(changed, any), lead = leads.get(key) && by.get(leads.get(key));
      lines.push({ on, of, units: mine, price, goal, own: itsOwn, curve: curves.has(on.where) ? on.where : '', market: said$, readOn, ...x, leads: lead && lead.id !== key ? lead : null, aside: any.flatMap(id => set.get(id) || []).filter(l => N(l.num) > asDay(today)).map(l => N(String(l.value).replace('#', ''))),
        changed: last ? { day: dayOf(last), says: last.lines.slice(0, 3) } : null, set: dayOf(any.flatMap(id => changed.get(id) || []).filter(c => !c.nights).sort((a, b) => b.id - a.id)[0]), off: of.every(l => l.off), inactive: of.every(l => l.inactive), tags: [...new Set(any.flatMap(id => got.tags.get(id) || []))] });
    }
    for (const l of lines) l.does = l.leads ? [] : P.suggested(said, rules.holds, l);
    return { any: true, own: got.own, today, lines, rules: said, goal: usual, every: [...every.values()][0] ?? null, curves: { '': whole, ...Object.fromEntries(curves) }, conns };
  }
  /* The goal of the listings that are one line, by their ids: the newest said of any of them, else what is said of all that the connection brought in, else the usual one. `own`: it is said of them */
  function goalIn(got, goal, every) {
    const said = new Map(); for (const l of got.links) if (l.of === goal && !(said.has(l.listing) && said.get(l.listing).id > l.id)) said.set(l.listing, l);
    return ids => { const g = ids.map(id => said.get(id)).filter(Boolean).sort((a, b) => b.id - a.id)[0]; return { own: !!g, goal: percentOf(g && g.value) ?? ids.flatMap(id => got.keepers.get(id) || []).map(c => every.get(c)).find(Boolean) ?? SAYS.goal }; };
  }
  /** For Reports (apps/7966592.js): what `paces` is to be asked for besides, so that what it reads holds the goals; and of what it read, the goal of a home by the ids of its listings */
  const linked = async () => { const at = await ids(); return at ? [at.goal] : []; };
  async function goalsIn(got) { const at = await ids(), of = goalIn(got, at ? at.goal : 0, at ? await goalsOf(at, [...new Set([...got.keepers.values()].flat())]) : new Map()); return list => of(list).goal; }
  // what is linked to these connections as the goal of all they brought in: Map(connection → percent), the newest of each
  async function goalsOf(at, conns) { const out = new Map(); if (conns.length) for (const r of await mench.links(q, { entity_in: at.goal, entity_out: conns, entity_type: INCLUDE, alone: true }, 'entity_out, value', 'id')) { const v = percentOf(r.value); if (v) out.set(N(r.entity_out), v); } return out; }
  // what is suggested of a home now: nothing that was set aside, and no other setting for some days after one was changed, so that it can show (`set`: the day it was)
  const SETS = ['base', 'min', 'max', 'sync'], waits = (l, today) => !!l.set && today - P.dayNo(l.set) < SAYS.given;
  const open = (l, today) => l.does.filter(d => !l.aside.includes(d.rule.id)).map(d => waits(l, today) ? { ...d, does: d.does.filter(x => !SETS.includes(x.key)) } : d).filter(d => d.does.length);

  // GET /api/pacereport, and ?only=reading while the market is being read: whether it still is
  async function page(me, { only = '', day = '' } = {}) {
    signedIn(me); if (only === 'reading') return { ok: true, reading: readings.has(me.id) };
    const at = await ids(); if (!at) return { ok: true, ready: false };
    const all = await read(me, at, { day, action: [READS, PRICES] }); if (!all) return { ok: true, ready: true, loading: true };
    if (!all.any) return { ok: true, ready: true, none: all.none, may: false, lines: [], rules: [] };
    const { today } = all, from = today - BACK + 1, win = w => w && { n: w.nights, s: w.sold, b: w.booked, r: w.rate, e: w.earned }, wins = x => Object.fromEntries(Object.entries(x).map(([k, w]) => [k, win(w)])), days = u => P.pickupOf(u, today - P.YEAR, BACK).days.map(d => d.booked);
    const lines = all.lines.map(l => ({ h: l.on.h, t: l.on.t, n: l.units.length, up: l.on.up ? undefined : l.of.length > 1 ? l.of.map(o => o.t) : undefined, where: l.on.where, cur: (l.price && l.price.cur) || l.on.cur || '', off: l.off || undefined, inactive: l.inactive || undefined, tags: l.tags, goal: l.goal, own: l.own || undefined, curve: l.curve,
      is: l.is, now: wins(l.now), was: wins(l.was), need30: l.need30, need90: l.need90, heading: l.heading, market: l.market, readOn: l.readOn || undefined, follows: l.leads ? l.leads.t : undefined, stake: P.stakeOf(l, (l.price && l.price.base) || l.now.last30.rate || 0),
      price: l.price && { conn: l.price.conn, app: l.price.app, mine: l.price.mine || l.price.lent, base: l.price.base, min: l.price.min, max: l.price.max, rec: l.price.recommended, sync: l.price.sync, sent: l.price.sent ? P.dayOf(l.price.sent) : '' },
      does: open(l, today).map(d => ({ rule: d.rule.h, why: d.why, does: d.does })), aside: l.does.filter(d => l.aside.includes(d.rule.id)).map(d => d.rule.h), changed: l.changed || undefined, waits: waits(l, today) || undefined,
      cal: { o: l.ahead.open, s: l.ahead.sold, p: l.ahead.paid.map(v => Math.round(v)), r: l.ahead.priced, yo: l.then ? l.then.open : null, ys: l.then ? l.then.sold : null }, py: l.old.length ? days(l.old) : null,
      picks: l.units.flatMap(u => u.stays.filter(s => !s.own && ((s.b >= from && s.b <= today) || (s.c >= from && s.c <= today))).map(s => ({ h: s.h, a: P.dayOf(s.a), z: P.dayOf(s.z), b: P.dayOf(s.b), c: s.c ? P.dayOf(s.c) : undefined, ch: s.ch, r: s.night === null ? null : Math.round(s.night) }))) }));
    return { ok: true, ready: true, may: true, sets: !!all.own, prices: !!all.own || somewhere(me, PRICES), admin: may(me, 'MayConnectApps') || somewhere(me, PRICES), today: P.dayOf(today), goal: all.every ?? all.goal, usual: all.goal, lines, rules: all.rules.map(r => ({ h: r.h, title: r.title, about: r.about, when: r.when, does: r.does, odd: r.odd.length || undefined })),
      curves: Object.fromEntries(Object.entries(all.curves).map(([k, c]) => [k, c && c.map(v => P.round(v, 3))])), shown: SAYS.shown, reading: readings.has(me.id) || undefined, stale: stale(me, all) || undefined };
  }
  // The number beside the tab: what is suggested for the homes Genie is on for. null while they are still being read
  async function count(me) { const at = me.viaKey ? null : await ids(); if (!at) return 0; const all = await read(me, at, { wait: 3000, action: [READS, PRICES] }); return all ? all.lines.filter(l => !l.off && !l.inactive).reduce((k, l) => k + open(l, all.today).length, 0) : null; }

  // How many nights of the next 30 days stand empty between two stays of these homes. null while they are still being read
  async function gaps(me) { const at = me.viaKey ? null : await ids(); if (!at) return 0; const all = await read(me, at, { wait: 3000, action: [READS, PRICES] }); return all ? all.lines.filter(l => !l.off && !l.inactive).reduce((n, l) => n + (Number(l.is.gaps) || 0), 0) : null; }

  // GET /api/pacereport/nights?listing=: what each of its coming nights costs, as its pricing tool says now, for whoever made the connection to it
  async function nights(me, { listing = '' } = {}) {
    signedIn(me);
    const at = await ids(), all = at && await read(me, at, { action: PRICES }); if (!all) return { ok: true, loading: true };
    const l = all.lines.find(x => low(x.on.h) === low(listing)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change"));
    if (!l.price || !(l.price.mine || l.price.lent)) return { ok: true, nights: [], currency: '', why: '' };
    const got = await pms.nightly(me, l.price.conn, l.on.h, P.dayOf(all.today), P.dayOf(all.today + AHEAD - 1)); return { ok: true, ...got };
  }

  /* ---------- the market, read once a day (a loop that references @PaceReading) and when somebody asks ---------- */
  const readings = new Map(), tried = new Map(), asks = often(() => SAYS.reads), interaction = (run, site, me, c) => mench.write(run, site.id, me.id, c.b ? INCLUDE : REMOVAL, { entity_in: c.a, entity_out: c.b, num: c.n, value: c.v, replaces: c.replaces });
  // whether this member can have the market read again: it was not read today, and they connected what prices a home Genie is on for
  const stale = (me, all) => tried.get(me.id) !== all.today && (its => its.length > 0 && !its.some(l => l.readOn >= asDay(all.today)))(all.lines.filter(l => !l.off && !l.inactive && l.price && l.price.mine));
  // What the tools say of the market of every home Genie is on for, written where it is another than the last time: { homes, changed, trouble }
  async function readMarket(site, me) {
    if (readings.has(me.id)) return readings.get(me.id);
    const work = (async () => {
      const at = await ids(), all = at && await read(me, at, { wait: 60000 }); if (!all || !all.any) return { homes: 0, changed: 0, trouble: all ? [] : [Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment")] };
      tried.set(me.id, all.today);
      const want = new Map(all.lines.filter(l => !l.off && !l.inactive && l.price && l.price.mine).map(l => [l.on.id, l])), { said, trouble } = await pms.marketOf(me, new Set(want.keys())), writes = [], day = asDay(all.today);
      const had = new Map((want.size ? await mench.links(q, { entity_in: Object.values(at.read).filter(Boolean), entity_out: [...want.keys()], entity_type: INCLUDE, alone: true }, 'id, entity_in, entity_out, value', 'id') : []).map(r => [N(r.entity_in) + ' ' + N(r.entity_out), r]));
      for (const [id, x] of said) for (const [k, v] of Object.entries(x)) { const of = at.read[k], was = of && had.get(of + ' ' + id); if (of && !(was && was.value === String(v))) writes.push({ a: of, b: id, n: day, v: String(v), replaces: was ? N(was.id) : null }); }
      for (let i = 0; i < writes.length; i += 200) await together(pool, async run => { for (const w of writes.slice(i, i + 200)) await interaction(run, site, me, w); });
      log('[pace] member ' + me.id + ' read the market of ' + said.size + ' of ' + want.size + ' homes: ' + writes.length + ' values written' + (trouble.length ? ', ' + trouble.length + ' connections did not answer' : ''));
      return { homes: said.size, changed: writes.length, trouble };
    })().finally(() => readings.delete(me.id));
    readings.set(me.id, work); return work;
  }
  async function loopRun(site, me) {
    const r = await readMarket(site, me), found = [];
    if (r.homes) found.push(r.homes === 1 ? Sx('SayReadTheMarketOf1Home7n9v', "read the market of 1 home: {}", r.changed === 1 ? Sx('Say1ValueChanged96cu', "1 value changed") : Sx('SayValuesChanged1nda', "{} values changed", r.changed)) : Sx('SayReadTheMarketOfHomes3nau', "read the market of {} homes: {}", r.homes, r.changed === 1 ? Sx('Say1ValueChanged96cu', "1 value changed") : Sx('SayValuesChanged1nda', "{} values changed", r.changed)));
    return { found, trouble: r.trouble };
  }

  /* POST /api/pacereport
     { do: 'goal', listing?, value }: the goal of one listing, or of all of them (every connection that brought them in); an empty value takes it back
     { do: 'aside', listing, rule }, { do: 'back', listing, rule }: a suggestion set aside for some days, and shown again
     { do: 'read' }: the market read now
     { do: 'nights', listing, what, pct, rule, confirmed }: some of its coming nights changed at the pricing tool, in two steps (nights, apps/3900164.js). The rule that suggested it then
       rests for some days, as one that was set aside does */
  async function act(site, me, body = {}) {
    signedIn(me);
    if (body.do === 'read') { if (!readings.has(me.id)) { if (!asks(me.id)) throw new pub.Say(Sx('SayTheMarketWasReadAMomentAgoTryAgainLater2jwi', "The market was read a moment ago. Try again later")); readMarket(site, me).catch(e => log('[pace] the market was not read for member ' + me.id + ': ' + String(e && e.message || e).slice(0, 160))); } return { ok: true, reading: true }; }
    const at = await ids(), all = at && await read(me, at, { wait: 60000, action: body.do === 'goal' ? '' : PRICES }); if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    if (body.do !== 'goal') await portfolio.mayChange(me, all.lines.map(x => x.on), body.listing, PRICES); const find = h => { const l = all.lines.find(x => low(x.on.h) === low(h)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change")); return l; };
    const placed = (of, on) => mench.links(q, { entity_in: of, entity_out: on, entity_type: INCLUDE, alone: true }, 'id, entity_out, value', 'id');
    // this rule suggests nothing for this home for so many days, or, with none, does again
    const rest = async (l, r, days) => { const had = (await placed(at.aside, [l.on.id, ...l.of.map(o => o.id)])).filter(x => x.value === '#' + r.id);
      await together(pool, async run => { for (const x of had) await interaction(run, site, me, { replaces: N(x.id) }); if (days) await interaction(run, site, me, { a: at.aside, b: l.on.id, n: asDay(all.today + days), v: '#' + r.id }); }); };
    if (body.do === 'goal') {
      const typed = String(body.value ?? '').trim(), v = percentOf(typed); if (typed && !v) throw new pub.Say(Sx('SayAGoalIsAPercentageFrom1To10036pn', "A goal is a percentage from 1 to 100"));
      const on = body.listing ? (l => [l.on.id, ...l.of.map(o => o.id)])(find(body.listing)) : all.conns, had = await placed(at.goal, on), to = body.listing ? [on[0]] : on;
      if (!v ? !had.length : had.length === to.length && had.every(r => r.value === String(v))) return { ok: true, interactions: 0 };
      await together(pool, async run => { for (const r of had) await interaction(run, site, me, { replaces: N(r.id) }); if (v) for (const id of to) await interaction(run, site, me, { a: at.goal, b: id, v: String(v) }); });
      return { ok: true, interactions: had.length + (v ? to.length : 0) };
    }
    if (body.do === 'aside' || body.do === 'back') {
      const l = find(body.listing), r = all.rules.find(x => low(x.h) === low(body.rule)); if (!r) throw new pub.Say(Sx('SayThatRuleIsNotThereAnyMore', "That rule is not there any more"));
      const on = body.do === 'aside'; await rest(l, r, on ? SAYS.aside : 0); return { ok: true, until: on ? P.dayOf(all.today + SAYS.aside) : undefined };
    }
    if (body.do === 'nights') {
      const l = find(body.listing); if (!l.price || !(l.price.mine || l.price.lent) || l.leads) throw new pub.Say(Sx('SayThePricesOfThisListingAreNotChangedFromHere', "The prices of this {listing} are not changed from here"));
      const list = P.nightsFor(String(body.what), l, all.today, SAYS.gap).map(x => ({ day: P.dayOf(x.day), pct: N(body.pct) || 0, stay: x.stay || 0 }));
      const done = await pms.nights(site, me, { connection: l.price.conn, listing: l.on.h, nights: list, reason: 'Mench', confirmed: body.confirmed === true }), r = done.sent && all.rules.find(x => low(x.h) === low(body.rule));
      if (r) await rest(l, r, SAYS.given); return done;
    }
    throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
  }
  return { page, count, gaps, nights, act, readMarket, loopRun, linked, goalsIn };
};
Object.assign(module.exports, { READ, percentOf, asDay });
