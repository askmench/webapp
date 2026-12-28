// App 7930787 on mench.com: Pace Report (@PaceReport): how fast the nights of each home are filling, and what to change. A tab of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A line is what is priced together: a home a pricing tool holds, or the units of a multi-unit that have one price between them. What a line is measured by is in apps/7930787.pace.js.
   All of it is read from the ledger as it is asked for: every booking there ever was with the day it was made and the day it was called off, the nights a calendar is closed, the prices the
   pricing tool holds, what it said of the market, and the goal.

   On the ledger, each an Include link:

     @PaceGoal -> a listing, or -> a connection         how many of 100 nights are to be booked: of one listing, of every listing the connection brought in. Where nobody says it, the number
                                                        @OccupancyGoal holds
     @PaceMarket30 ... -> a listing                     what the pricing tool said of its market, its value the percent and its number the day it was read (READ). Written when it changed, over the one
                                                        before, so what a market was on any day can be read back. No list or search shows them (@PrivateValues)
     @PaceSetAside -> a listing                         a suggestion somebody does not want for now: its value names the rule (#id), its number the day it comes back

   What it suggests is said by rules, each an intent that references @PaceRules (rules.js): the measures it asks about are the entities of @PaceMeasures, what it may propose those of @PaceChanges.
   Nothing here changes a price: a change is reviewed and sent through the connection (settings and nights, apps/3900164.js), by an administrator.

   Who: whoever may change the settings of a listing, as in Arbitrage (settable, portfolio.js). The market is read by whoever made the connection to the pricing tool, for everybody who reads the listing. */
const together = require('../together'), rules = require('../rules'), often = require('../often'), P = require('./7930787.pace'), MENU = require('./7930787.menus');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const { INCLUDE, VOID } = require('../ids');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, '');
const SAYS = require('../numbers')({ goal: 'OccupancyGoal', aside: 'DaysASuggestionIsSetAside', given: 'DaysAPriceChangeIsGiven', least: 'NightsThatSayAPace', gap: 'NightsAGapHas', shown: 'BookingsShownInPickup', reads: 'MarketReadsAnHour' });
const READ = { next7: 'PaceMarket7', next30: 'PaceMarket30', next90: 'PaceMarket90', last30: 'PaceMarketLast30', rate: 'PaceMarketRate30', atMinimum: 'PaceNightsAtMinimum30' };
const AHEAD = 90, BACK = 30;                                  // the days its calendar goes on, and the days Pickup can look back
const listed = menu => Object.entries(MENU[menu]).filter(([k]) => k !== '_');
const percentOf = v => { const m = /^(\d{1,3})(?:\.\d+)?\s*%?$/.exec(String(v ?? '').trim()); return m && N(m[1]) >= 1 && N(m[1]) <= 100 ? N(m[1]) : null; };
const asDay = no => N(P.dayOf(no).replace(/-/g, ''));         // the day a link holds as its number: 20261227

module.exports = ({ q, pool, pub, pms, portfolio, born, home, admins = new Set(), log = () => {} }) => {
  async function ids() {
    const at = await born.idsOf(q, ['PaceRules', 'PaceGoal', 'PaceSetAside', 'PMSPriceChanges', ...Object.values(READ), ...listed('PaceMeasures').map(x => x[1]), ...listed('PaceChanges').map(x => x[1])]), of = h => N(at[low(h)]) || 0;
    const out = { rules: of('PaceRules'), goal: of('PaceGoal'), aside: of('PaceSetAside'), changed: of('PMSPriceChanges'), read: Object.fromEntries(Object.entries(READ).map(([k, h]) => [k, of(h)])), when: new Map(listed('PaceMeasures').map(([k, h]) => [of(h), k]).filter(x => x[0])), does: new Map(listed('PaceChanges').map(([k, h]) => [of(h), k]).filter(x => x[0])) };
    return out.rules && out.goal && out.aside ? out : null;
  }
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const rulesNow = at => rules.read(q, { of: at.rules, when: at.when, does: at.does, by: [home, ...admins] });

  /* What this member looks after, measured: { today, lines, rules, goal, curves }, null while their listings and bookings are still being read.
     A line: { on, t, units, price, goal, is, now, was, ... } (P.measured), `on` the listing it is known and priced by, `leads` the listing whose price it follows, if any */
  async function read(me, at, { day = '', wait } = {}) {
    const [got, prices] = await Promise.all([portfolio.paces(me, [at.goal, at.aside, at.changed, ...Object.values(at.read)].filter(Boolean), { wait }), pms.pricesOf(me)]);
    if (!got || got.none || !got.any) return got && { none: !!got.none, any: false, lines: [], rules: [] };
    const today = P.dayNo(/^\d{4}-\d{2}-\d{2}$/.test(day) ? day : [...got.day.values()].sort()[0] || new Date().toISOString()), by = new Map(got.listings.map(l => [l.id, l])), units = new Map();
    const no = s => s ? P.dayNo(s) : 0, unit = id => units.get(id) || units.set(id, { id, since: 0, shut: (got.shut.get(id) || []).map(([a, z]) => [a ? no(a) : 0, z ? no(z) : today + 1000]), stays: [], via: [] }).get(id);
    for (const s of got.stays) { const a = no(s.a), z = no(s.z), u = unit(s.listing); u.stays.push({ a, z, b: Math.min(no(s.b), a), c: no(s.c), night: s.fare > 0 ? s.fare / (z - a) : null, own: s.none, ch: s.ch, h: s.h, cur: s.cur }); if (!s.c && (!u.since || a < u.since)) u.since = a; }
    // what stands on a multi-unit itself is a stay in the first of its units that is free
    const kids = id => got.listings.filter(l => l.up === id);
    for (const l of got.listings) if (l.multi && units.has(l.id)) for (const s of units.get(l.id).stays) { const free = kids(l.id).map(k => unit(k.id)).find(u => u.stays.every(x => x.c || x.z <= s.a || x.a >= s.z)); if (free) free.stays.push(s); }
    // a home that is listed twice, or as a whole and by the room: a stay on one listing takes the night from the other too, and is told of only once
    for (const { a, b } of got.closes) if (units.has(a) && units.get(a).stays.length && by.has(b) && !by.get(b).multi && !by.get(a).multi) { const u = unit(b), via = units.get(a).stays.filter(s => !s.own); u.via.push(...via); u.since = Math.min(u.since || Infinity, ...via.filter(s => !s.c).map(s => s.a)); if (u.since === Infinity) u.since = 0; }
    // which are priced together: the units of a multi-unit the tool prices, unless a unit has prices of its own that go out
    const alone = l => { const p = prices.get(l.id); return !!p && p.base > 0 && (p.sync !== false || !(prices.get(l.up) || {}).base); }, groups = new Map();
    for (const l of got.listings) if (!l.multi) { const key = l.up && !alone(l) && (prices.get(l.up) || {}).base > 0 ? l.up : l.id; groups.set(key, [...(groups.get(key) || []), l]); }
    const links = kind => { const out = new Map(); for (const l of got.links) if (l.of === kind) out.set(l.listing, [...(out.get(l.listing) || []), l]); return out; }, newest = (map, ids) => ids.flatMap(id => map.get(id) || []).sort((a, b) => b.id - a.id)[0];
    const goals = links(at.goal), set = links(at.aside), changed = links(at.changed), market = Object.fromEntries(Object.entries(at.read).map(([k, id]) => [k, links(id)])), leads = new Map(got.priced.map(l => [l.b, l.a]));
    const conns = [...new Set([...got.keepers.values()].flat())], every = await goalsOf(at, conns), usual = SAYS.goal, when = await timesOf([...changed.values()].flat().map(l => l.id));
    // how early nights sell: by the city where enough were sold there, else over all of them
    const live = l => !l.off && !l.inactive, all = got.listings.filter(l => !l.multi && live(l)).map(l => unit(l.id)), whole = P.curveOf(all, today, SAYS.least), cities = new Map();
    for (const l of got.listings) if (!l.multi && live(l)) cities.set(l.where, [...(cities.get(l.where) || []), unit(l.id)]);
    const curves = new Map([...cities].map(([k, us]) => [k, P.curveOf(us, today, SAYS.least * 3)]).filter(x => x[1])), said = await rulesNow(at), lines = [];
    for (const [key, of] of groups) {
      const on = by.get(key), own = of.map(l => l.id), any = [key, ...own], p = prices.get(key) || own.map(id => prices.get(id)).find(Boolean) || null, mine = of.map(l => unit(l.id)); if (!on) continue;
      if (!mine.some(u => u.stays.length || u.via.length) && !p) continue;      // nothing was ever booked here, and nobody prices it: there is nothing to say
      const g = newest(goals, any), goal = percentOf(g && g.value) ?? any.flatMap(id => got.keepers.get(id) || []).map(c => every.get(c)).find(Boolean) ?? usual;
      const said$ = {}; let readOn = 0; for (const [k, map] of Object.entries(market)) { const l = newest(map, any); if (l && l.value !== null && l.value !== '') { said$[k] = N(l.value); readOn = Math.max(readOn, N(l.num) || 0); } }
      const price = p && { ...p, sent: p.sent ? P.dayNo(p.sent) : 0 }, curve = curves.get(on.where) || whole, x = P.measured({ units: mine, goal, curve, market: said$, price, gap: SAYS.gap }, today), last = newest(changed, any), lead = leads.get(key) && by.get(leads.get(key));
      lines.push({ on, of, units: mine, price, goal, own: !!g, curve: curves.has(on.where) ? on.where : '', market: said$, readOn, ...x, leads: lead && lead.id !== key ? lead : null, aside: any.flatMap(id => set.get(id) || []).filter(l => N(l.num) > asDay(today)).map(l => N(String(l.value).replace('#', ''))),
        changed: last ? { day: when.get(last.id), says: String(last.value || '').split('\n').slice(0, 3) } : null, set: (l => l && when.get(l.id))(any.flatMap(id => changed.get(id) || []).filter(l => !N(l.num)).sort((a, b) => b.id - a.id)[0]) || '', off: of.every(l => l.off), inactive: of.every(l => l.inactive), tags: [...new Set(any.flatMap(id => got.tags.get(id) || []))] });
    }
    for (const l of lines) l.does = l.leads ? [] : P.suggested(said, rules.holds, l);
    return { any: true, today, lines, rules: said, goal: usual, every: [...every.values()][0] ?? null, curves: { '': whole, ...Object.fromEntries(curves) }, conns };
  }
  // what is linked to these connections as the goal of all they brought in: Map(connection → percent), the newest of each
  async function goalsOf(at, conns) { const out = new Map(); if (conns.length) for (const r of await q(`SELECT entity_out, value FROM mench.links WHERE entity_in = $1 AND entity_out = ANY($2::bigint[]) AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [at.goal, conns])) { const v = percentOf(r.value); if (v) out.set(N(r.entity_out), v); } return out; }
  const timesOf = async list => new Map((list.length ? await q(`SELECT id, time FROM mench.chains WHERE id = ANY($1::bigint[])`, [list]) : []).map(r => [N(r.id), new Date(r.time).toISOString().slice(0, 10)]));
  // what is suggested of a home now: nothing that was set aside, and no other setting for some days after one was changed, so that it can show (`set`: the day it was)
  const SETS = ['base', 'min', 'max', 'sync'], waits = (l, today) => !!l.set && today - P.dayNo(l.set) < SAYS.given;
  const open = (l, today) => l.does.filter(d => !l.aside.includes(d.rule.id)).map(d => waits(l, today) ? { ...d, does: d.does.filter(x => !SETS.includes(x.key)) } : d).filter(d => d.does.length);

  // GET /api/pacereport, and ?only=reading while the market is being read: whether it still is
  async function page(me, { only = '', day = '' } = {}) {
    signedIn(me); if (only === 'reading') return { ok: true, reading: readings.has(me.id) };
    const at = await ids(); if (!at) return { ok: true, ready: false };
    const all = await read(me, at, { day }); if (!all) return { ok: true, ready: true, loading: true };
    if (!all.any) return { ok: true, ready: true, none: all.none, may: false, lines: [], rules: [] };
    const { today } = all, from = today - BACK + 1, win = w => w && { n: w.nights, s: w.sold, b: w.booked, r: w.rate, e: w.earned }, wins = x => Object.fromEntries(Object.entries(x).map(([k, w]) => [k, win(w)])), days = u => P.pickupOf(u, today - P.YEAR, BACK).days.map(d => d.booked);
    const lines = all.lines.map(l => ({ h: l.on.h, t: l.on.t, n: l.units.length, up: l.on.up ? undefined : l.of.length > 1 ? l.of.map(o => o.t) : undefined, where: l.on.where, cur: (l.price && l.price.cur) || l.on.cur || '', off: l.off || undefined, inactive: l.inactive || undefined, tags: l.tags, goal: l.goal, own: l.own || undefined, curve: l.curve,
      is: l.is, now: wins(l.now), was: wins(l.was), need30: l.need30, need90: l.need90, heading: l.heading, market: l.market, readOn: l.readOn || undefined, follows: l.leads ? l.leads.t : undefined, stake: P.stakeOf(l, (l.price && l.price.base) || l.now.last30.rate || 0),
      price: l.price && { conn: l.price.conn, app: l.price.app, mine: l.price.mine, base: l.price.base, min: l.price.min, max: l.price.max, rec: l.price.recommended, sync: l.price.sync, sent: l.price.sent ? P.dayOf(l.price.sent) : '' },
      does: open(l, today).map(d => ({ rule: d.rule.h, why: d.why, does: d.does })), aside: l.does.filter(d => l.aside.includes(d.rule.id)).map(d => d.rule.h), changed: l.changed || undefined, waits: waits(l, today) || undefined,
      cal: { o: l.ahead.open, s: l.ahead.sold, p: l.ahead.paid.map(v => Math.round(v)), r: l.ahead.priced, yo: l.then ? l.then.open : null, ys: l.then ? l.then.sold : null }, py: l.old.length ? days(l.old) : null,
      picks: l.units.flatMap(u => u.stays.filter(s => !s.own && ((s.b >= from && s.b <= today) || (s.c >= from && s.c <= today))).map(s => ({ h: s.h, a: P.dayOf(s.a), z: P.dayOf(s.z), b: P.dayOf(s.b), c: s.c ? P.dayOf(s.c) : undefined, ch: s.ch, r: s.night === null ? null : Math.round(s.night) }))) }));
    return { ok: true, ready: true, may: true, admin: admins.has(me.id), today: P.dayOf(today), goal: all.every ?? all.goal, usual: all.goal, lines, rules: all.rules.map(r => ({ h: r.h, title: r.title, about: r.about, when: r.when, does: r.does, odd: r.odd.length || undefined })),
      curves: Object.fromEntries(Object.entries(all.curves).map(([k, c]) => [k, c && c.map(v => P.round(v, 3))])), shown: SAYS.shown, reading: readings.has(me.id) || undefined, stale: stale(me, all) || undefined };
  }
  // The number beside the tab: what is suggested for the homes Genie is on for. null while they are still being read
  async function count(me) { const at = me.viaKey ? null : await ids(); if (!at) return 0; const all = await read(me, at, { wait: 3000 }); return all ? all.lines.filter(l => !l.off && !l.inactive).reduce((k, l) => k + open(l, all.today).length, 0) : null; }

  // GET /api/pacereport/nights?listing=: what each of its coming nights costs, as its pricing tool says now, for whoever made the connection to it
  async function nights(me, { listing = '' } = {}) {
    signedIn(me);
    const at = await ids(), all = at && await read(me, at); if (!all) return { ok: true, loading: true };
    const l = all.lines.find(x => low(x.on.h) === low(listing)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change"));
    if (!l.price || !l.price.mine) return { ok: true, nights: [], currency: '', why: '' };
    const got = await pms.nightly(me, l.price.conn, l.on.h, P.dayOf(all.today), P.dayOf(all.today + AHEAD - 1)); return { ok: true, ...got };
  }

  /* ---------- the market, read once a day (a loop that references @PaceReading) and when somebody asks ---------- */
  const readings = new Map(), tried = new Map(), asks = often(() => SAYS.reads), chain = (run, site, me, c) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [N(site.id), N(me.id), c.b ? INCLUDE : VOID, c.a ?? null, c.b ?? null, c.n ?? null, c.v ?? null, c.voids ?? null]);
  // whether this member can have the market read again: it was not read today, and they connected what prices a home Genie is on for
  const stale = (me, all) => tried.get(me.id) !== all.today && (its => its.length > 0 && !its.some(l => l.readOn >= asDay(all.today)))(all.lines.filter(l => !l.off && !l.inactive && l.price && l.price.mine));
  // What the tools say of the market of every home Genie is on for, written where it is another than the last time: { homes, changed, trouble }
  async function readMarket(site, me) {
    if (readings.has(me.id)) return readings.get(me.id);
    const work = (async () => {
      const at = await ids(), all = at && await read(me, at, { wait: 60000 }); if (!all || !all.any) return { homes: 0, changed: 0, trouble: all ? [] : [Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment")] };
      tried.set(me.id, all.today);
      const want = new Map(all.lines.filter(l => !l.off && !l.inactive && l.price && l.price.mine).map(l => [l.on.id, l])), { said, trouble } = await pms.marketOf(me, new Set(want.keys())), writes = [], day = asDay(all.today);
      const had = new Map((want.size ? await q(`SELECT id, entity_in, entity_out, value FROM mench.links WHERE entity_in = ANY($1::bigint[]) AND entity_out = ANY($2::bigint[]) AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [Object.values(at.read).filter(Boolean), [...want.keys()]]) : []).map(r => [N(r.entity_in) + ' ' + N(r.entity_out), r]));
      for (const [id, x] of said) for (const [k, v] of Object.entries(x)) { const of = at.read[k], was = of && had.get(of + ' ' + id); if (of && !(was && was.value === String(v))) writes.push({ a: of, b: id, n: day, v: String(v), voids: was ? N(was.id) : null }); }
      for (let i = 0; i < writes.length; i += 200) await together(pool, async run => { for (const w of writes.slice(i, i + 200)) await chain(run, site, me, w); });
      if (writes.length) portfolio.look(); log('[pace] member ' + me.id + ' read the market of ' + said.size + ' of ' + want.size + ' homes: ' + writes.length + ' values written' + (trouble.length ? ', ' + trouble.length + ' connections did not answer' : ''));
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
    const at = await ids(), all = at && await read(me, at, { wait: 60000 }); if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const find = h => { const l = all.lines.find(x => low(x.on.h) === low(h)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change")); return l; };
    const placed = (of, on) => q(`SELECT id, entity_out, value FROM mench.links WHERE entity_in = $1 AND entity_out = ANY($2::bigint[]) AND type = ${INCLUDE} AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [of, on]);
    // this rule suggests nothing for this home for so many days, or, with none, does again
    const rest = async (l, r, days) => { const had = (await placed(at.aside, [l.on.id, ...l.of.map(o => o.id)])).filter(x => x.value === '#' + r.id);
      await together(pool, async run => { for (const x of had) await chain(run, site, me, { voids: N(x.id) }); if (days) await chain(run, site, me, { a: at.aside, b: l.on.id, n: asDay(all.today + days), v: '#' + r.id }); }); portfolio.look(); };
    if (body.do === 'goal') {
      const typed = String(body.value ?? '').trim(), v = percentOf(typed); if (typed && !v) throw new pub.Say(Sx('SayAGoalIsAPercentageFrom1To10036pn', "A goal is a percentage from 1 to 100"));
      const on = body.listing ? (l => [l.on.id, ...l.of.map(o => o.id)])(find(body.listing)) : all.conns, had = await placed(at.goal, on), to = body.listing ? [on[0]] : on;
      if (!v ? !had.length : had.length === to.length && had.every(r => r.value === String(v))) return { ok: true, chains: 0 };
      await together(pool, async run => { for (const r of had) await chain(run, site, me, { voids: N(r.id) }); if (v) for (const id of to) await chain(run, site, me, { a: at.goal, b: id, v: String(v) }); }); portfolio.look();
      return { ok: true, chains: had.length + (v ? to.length : 0) };
    }
    if (body.do === 'aside' || body.do === 'back') {
      const l = find(body.listing), r = all.rules.find(x => low(x.h) === low(body.rule)); if (!r) throw new pub.Say(Sx('SayThatRuleIsNotThereAnyMore', "That rule is not there any more"));
      const on = body.do === 'aside'; await rest(l, r, on ? SAYS.aside : 0); return { ok: true, until: on ? P.dayOf(all.today + SAYS.aside) : undefined };
    }
    if (body.do === 'nights') {
      const l = find(body.listing); if (!l.price || !l.price.mine || l.leads) throw new pub.Say(Sx('SayThePricesOfThisListingAreNotChangedFromHere', "The prices of this {listing} are not changed from here"));
      const list = P.nightsFor(String(body.what), l, all.today, SAYS.gap).map(x => ({ day: P.dayOf(x.day), pct: N(body.pct) || 0, stay: x.stay || 0 }));
      const done = await pms.nights(site, me, { connection: l.price.conn, listing: l.on.h, nights: list, reason: 'Mench', confirmed: body.confirmed === true }), r = done.sent && all.rules.find(x => low(x.h) === low(body.rule));
      if (r) await rest(l, r, SAYS.given); return done;
    }
    throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
  }
  return { page, count, nights, act, readMarket, loopRun };
};
Object.assign(module.exports, { READ, percentOf, asDay });
