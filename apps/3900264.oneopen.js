// App 3900264 on mench.com: Reservations (@Reservations). One unit of a license-exempt multi-unit on sale at a time: a loop closes the others that are free at the PMS, and opens them as the one on sale is taken.
// What Mench is, in full: https://mench.com/about
'use strict';
/* "The objective ... is to make sure that only 1 day in any given day is available in the multi-unit children. The remainder are going to get blocked ... as soon as someone books any given day ... it would detect,
   'Oh, there's a new booking,' and then would adjust ... until everything gets sold out one by one."

   On Mench:
     @OneUnitOnSale   the work. A loop that references it does the check at each of its runs, and at once for the reservations that come in, change or end (it stands under @WhenAReservationChanges). Under it stands
                      each unit the check holds nights closed on (an include link, written as whoever wrote the loop), so that they are found again once its multi-unit is kept no more.
     the numbers      @UnitsOnSaleOfAMultiUnit: how many free units stay on sale for a night. @MonthsOneUnitIsKeptOnSale: how far ahead. @NightRangesChangedInARun: how many changes one run makes at the PMS.

   Which multi-units: those its writer reads that Genie is on for, that are active and listed, and that their PMS says are exempt from a license while it holds no number: as Licenses reads it (apps/3900176.js, multis).

   The check, for each of them:
     1. The calendar of each of its active units is read from the PMS at that moment, from today there to as far as one request reaches. A night is taken where anything but this check closes it: somebody stays,
        an owner does, a person closed it, a rule did. It is the check's own where it is closed by hand with a note that names @OneUnitOnSale by its number: by that note its nights are known, and no other night is
        ever opened.
     2. A reservation that waits on the multi-unit for a unit is given one to wait for: a unit that is free on all its nights, which stays open for them. Where none is, one more unit stays open on each of its nights.
     3. For each night up to the months that are kept, the units that are not taken stay open where they wait for such a reservation, and beside those the first so many as they are listed: so the first unit is
        sold first, and then the next. Every other unit that is free is closed. Further ahead nothing is closed, and what the check closed there is opened.
     4. What that asks of the PMS is sent a range of nights at a time, the openings first, so that never fewer units are on sale than are meant to be. The first nights closed in a run are read again at once: where
        the PMS did not keep their note, they are opened and nothing more is closed, since nights the check cannot tell from a person's it could never open again. Each unit's changes are written on Mench as every
        change at a PMS is (pms.changedTo), in the name of whoever wrote the loop.

   A unit the check closed nights on, whose multi-unit is exempt no more, is not among those Genie is on for any more, or that is no unit of one, has every such night opened again and is taken from under
   @OneUnitOnSale. Where the licenses of a multi-unit are not read, nothing is known of it and nothing is changed.

   Who may: whoever may close nights by hand, through the same connection (apps/3900264.change.js, hands). It asks no AI model. */
const mench = require('../interactions'), together = require('../together');
const Sx = require('../say');
const { INCLUDE } = require('../ids');
const KEPT = require('../numbers')({ open: 'UnitsOnSaleOfAMultiUnit', months: 'MonthsOneUnitIsKeptOnSale', changes: 'NightRangesChangedInARun', far: 'NightsBlockedAtOnce' });
const N = Number, plus = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), next = day => plus(day, 1), nightsIn = (a, z) => Math.round((Date.parse(z) - Date.parse(a)) / 864e5);
/** the first day that is kept no more: the first of the month after the one that lies so many months ahead, so that it moves once a month */
const until = (today, months) => { const d = new Date(today + 'T00:00:00Z'); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + Math.max(0, Math.floor(months)) + 1, 1)).toISOString().slice(0, 10); };
const daysFrom = (from, to) => { const out = []; for (let d = from; d < to; d = next(d)) out.push(d); return out; };
/** nights one after another as one: [{ from, to: the first day after }] */
const ranges = days => { const out = []; for (const d of [...days].sort()) { const last = out[out.length - 1]; if (last && last.to === d) last.to = next(d); else out.push({ from: d, to: next(d) }); } return out; };

/** What has to change at the PMS so that of a multi-unit's units only so many are on sale for a night.
    units: [{ id, taken: Set(day), mine: Set(day) }] as they are listed; days: the nights that are kept; beyond: the nights read after them; parked: [{ in, out }] the reservations that wait for a unit, the soonest first;
    keep: how many stay on sale. → [{ unit, open, from, to: the first day after }], the openings first. Pure */
function plan({ units, days, beyond = [], parked = [], keep = 1 }) {
  const free = (u, d) => !u.taken.has(d), waits = new Map(units.map(u => [u.id, new Set()])), more = new Map(), want = new Map(units.map(u => [u.id, { open: [], close: [] }]));
  for (const b of parked) {
    const nights = days.filter(d => d >= b.in && d < b.out); if (!nights.length) continue;
    const fits = units.filter(u => nights.every(d => free(u, d) && !waits.get(u.id).has(d))), u = fits.find(x => nights.every(d => !x.mine.has(d))) || fits[0];      // (one that is open already before one that has to be opened)
    if (u) for (const d of nights) waits.get(u.id).add(d); else for (const d of nights) more.set(d, (more.get(d) || 0) + 1);
  }
  for (const d of days) {
    const can = units.filter(u => free(u, d)), rest = can.filter(u => !waits.get(u.id).has(d)), on = new Set([...can.filter(u => waits.get(u.id).has(d)), ...rest.slice(0, Math.max(1, Math.floor(keep)) + (more.get(d) || 0))].map(u => u.id));
    for (const u of can) { if (on.has(u.id)) { if (u.mine.has(d)) want.get(u.id).open.push(d); } else if (!u.mine.has(d)) want.get(u.id).close.push(d); }
  }
  for (const d of beyond) for (const u of units) if (u.mine.has(d) && free(u, d)) want.get(u.id).open.push(d);
  const of = open => units.flatMap(u => ranges(want.get(u.id)[open ? 'open' : 'close']).map(r => ({ unit: u.id, open, ...r })));
  return [...of(true), ...of(false)];
}

/** q, pool: Mench. pms, rebook: how a PMS is changed, and through which connection a member may (apps/3900164.js, apps/3900264.change.js). portfolio: what a member's connections brought in (apps/3900176.js). born: an entity by its birth.
    host(site): the address the note of a night names. pause(ms): a wait @param {any} x */
module.exports = ({ q, pool, pms, rebook, portfolio, born, Say = Error, host = () => '', log = () => {}, pause = ms => new Promise(done => { const t = setTimeout(done, ms); if (t.unref) t.unref(); }) }) => {
  const ids = async () => N((await born.idsOf(q, ['OneUnitOnSale'])).oneunitonsale) || 0;
  // the units nights are held closed on: unit → the link that says so
  const kept = async list => new Map((await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'id, entity_out', 'id')).map(r => [N(r.entity_out), N(r.id)]));
  // The note of a night the check closed: by the number of @OneUnitOnSale in it, which never changes, the check knows its own nights, whatever the words beside it say by then
  const noteOf = (site, list) => Sx('SayOneUnitOnSaleAtATimeMenchClosedThisNightAndO2oy4', "One unit on sale at a time: {Mench} closed this night, and opens it by itself") + ' ' + [host(site), '@' + list].filter(Boolean).join('/'), isOwn = (list, note) => new RegExp('@' + list + '(?!\\d)').test(String(note || ''));
  // A unit's nights as its PMS holds them at this moment, from `from` to before `to`: { taken, mine: Set(day), to: the first day its calendar did not give }; null where it gives none, or not from that day on
  async function nightsOf(list, h, from, to) {
    const all = h.way.does.holds ? await rebook.said(h.way, () => h.way.does.holds(h.client, h.id, from, to)) : null, rows = all ? all.list : h.way.does.holds ? null : await rebook.said(h.way, () => h.way.does.taken(h.client, h.id, from, to));
    if (!rows || (all && (!all.nights || all.from !== from || nightsIn(all.from, all.to) !== all.nights))) return null;      // (a calendar with a night missing is not taken for one that is free)
    const taken = new Set(), mine = new Set(); for (const x of rows) { if (x.why === 'hand' && isOwn(list, x.note)) mine.add(x.day); else taken.add(x.day); }
    return { taken, mine, to: all ? [all.to, to].sort()[0] : to };
  }
  const sends = async (h, range, open, note) => rebook.said(h.way, () => h.way.does.nights(h.client, h.id, { from: range.from, to: range.to, open, reason: open ? undefined : (h.way.reasons || {}).hold, why: note }));
  const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');      // (a listing's name is no reference)

  /* The check, as `me` and for what `me` reads. bookings: the reservations that changed, where it is done for their multi-units alone (null: for all, and what is kept no more is let go). dry: nothing is sent and nothing written.
     → { multis, units, closed, opened: nights, ranges: changes sent, held: nights it holds closed after it, freed: [units let go], left: changes that wait for the next run, notes, trouble? } */
  async function check(site, me, { bookings = null, dry = false } = {}) {
    const list = await ids(), touched = { true: new Set(), false: new Set() }, report = { multis: 0, units: 0, closed: 0, opened: 0, ranges: 0, held: 0, freed: [], left: 0, notes: [], get closedOn() { return touched.false.size; }, get openedOn() { return touched.true.size; } };
    if (!list) return { ...report, trouble: [Sx('SayOneUnitOnSaleIsNotOnMenchYet2vy0', "{@OneUnitOnSale} is not on {Mench} yet")] };
    const on = await kept(list), P = await portfolio.multis(me, { wait: 90000, also: [...on.keys()] });
    if (!P) { if (bookings) throw Object.assign(new Say(Sx('SayYourReservationsAreStillBeingReadTryAgainInA5ht4', "Your {reservations} are still being read. Try again in a minute")), { again: true }); return { ...report, trouble: [Sx('SayTheListingsWereStillBeingReadTheNextRunLooks6l9k', "the {listings} were still being read: the next run looks again")] }; }
    const only = bookings ? new Set(P.of(bookings)) : null, scope = P.rows.filter(m => m.exempt === true && m.units.some(u => u.active) && (!only || only.has(m.id)));
    const letGo = only ? [] : [...on.keys()].map(id => P.units.get(id)).filter(u => { const m = u && u.multi ? P.rows.find(x => x.id === u.multi) : null; return u && !(m && m.exempt !== false); });      // (exempt, or not known: kept as it is)
    if (!only) for (const m of P.rows.filter(x => x.exempt === null && x.units.some(u => on.has(u.id)))) report.notes.push(Sx('SayItsLicensesAreNotReadSoNothingWasChangedTher4s2l', "{}: its {licenses} are not read, so nothing was changed there", inert(m.t)));
    if (!scope.length && !letGo.length) return report;
    const handOf = await rebook.hands(me), note = noteOf(site, list), left = { n: Math.max(0, Math.floor(KEPT.changes)) }, placed = new Set(on.keys()), tried = { sure: dry, lost: false };      // (sure: the PMS was seen to keep the line of a night this run closed; lost: it was seen not to)
    // one change at the PMS: the range is sent, and counted. false where this run may send no more
    const send = async (h, u, s) => {
      if (dry) { report[s.open ? 'opened' : 'closed'] += nightsIn(s.from, s.to); report.ranges++; touched[s.open].add(u.id); return true; }
      if (left.n <= 0) { report.left++; return false; }
      if (!s.open && !placed.has(u.id)) { await together(pool, run => mench.write(run, site.id, me.id, INCLUDE, { entity_in: list, entity_out: u.id })); placed.add(u.id); }
      left.n--; await sends(h, s, s.open, note); report[s.open ? 'opened' : 'closed'] += nightsIn(s.from, s.to); report.ranges++; touched[s.open].add(u.id);
      if (!s.open && !tried.sure) {                              // the first nights closed: are they known again as the check's own?
        let back = null; for (const wait of [1500, 4000, 10000]) { await pause(wait); back = await nightsOf(list, h, s.from, s.to).catch(() => null); if (back && daysFrom(s.from, s.to).every(d => back.mine.has(d))) break; back = null; }
        if (!back) { tried.lost = true; await sends(h, s, true, note).catch(() => {}); report.closed -= nightsIn(s.from, s.to); touched.false.delete(u.id); throw new Say(Sx('SayDidNotKeepTheLineThatSaysWhoClosedTheseNight39xw', "{} did not keep the line that says who closed these nights, so they were opened again and nothing more is closed", h.way.app)); }
        tried.sure = true;
      }
      return true;
    };
    const wrote = async (h, u, m, did) => { if (dry || !did.length) return;
      const words = did.slice(0, 20).map(s => (s.open ? Sx('SayNightsOpenedTo0xih', "Nights opened: {} to {}", s.from, s.to) : Sx('SayNightsBlockedTo9nqf', "Nights blocked: {} to {}", s.from, s.to)));
      await pms.changedTo(h.way, me, u.id, { why: m ? Sx('SayOnlySoManyUnitsOfAreOnSaleAtATime9z2n', "Only so many units of {} are on sale at a time", inert(m.t)) : Sx('SayItsMultiUnitIsNotKeptToFewUnitsOnSaleAnyMore5a0s', "Its {multi-unit} is not kept to few units on sale any more"), words: did.length > 20 ? [...words, Sx('SayAndMore9k2r', "and {} more", did.length - 20)] : words }).catch(e => report.notes.push(Sx('SayWhatWasChangedWasNotWrittenOnMench57jk', "{}: what was changed was not written on {Mench}: {}", inert(u.t), String(e && e.message || e).slice(0, 100))));
      try { pms.readSoon(h.way.id, 'PMSBlocks', h.id); } catch (e) { /* the next reading of the calendars brings it in */ } };
    for (const m of scope) {
      const units = m.units.filter(u => u.active), from = m.day, far = plus(from, Math.max(1, Math.floor(KEPT.far))), hands = [], read = [];
      try {
        for (const u of units) { const h = await handOf(u); if (!h.way) throw new Say(h.why); hands.push(h); }
        for (const h of hands) { const r = await nightsOf(list, h, from, far); if (!r) throw new Say(Sx('SayDoesNotGiveTheCalendarOfThisHomeJustNowNothi7ldw', "{} does not give the {calendar} of this home just now. Nothing was changed", h.way.app)); read.push(r); }
        const seen = read.map(r => r.to).sort()[0], end = [until(from, KEPT.months), seen].sort()[0];
        const steps = plan({ units: units.map((u, i) => ({ id: u.id, taken: read[i].taken, mine: read[i].mine })), days: daysFrom(from, end), beyond: daysFrom(end, seen), parked: m.parked, keep: KEPT.open });
        const at = new Map(units.map((u, i) => [u.id, i])), did = new Map(), failed = new Set(); report.multis++; report.units += units.length;
        try {
          for (const s of steps) { const i = at.get(s.unit), u = units[i]; if (failed.has(u.id)) continue;
            try { if (await send(hands[i], u, s)) did.set(u.id, [...(did.get(u.id) || []), s]); }
            catch (e) { if (e.silent || tried.lost) throw e; failed.add(u.id); report.notes.push(inert(u.t) + ': ' + String(e && e.message || e).slice(0, 140)); } }
        } finally { for (const [id, list$] of did) await wrote(hands[at.get(id)], units[at.get(id)], m, list$); }      // (whatever was changed is written on Mench, where the run ends early too)
        const now = new Map(read.map((r, i) => [units[i].id, new Set(r.mine)])); for (const [id, list$] of did) for (const s of list$) for (const d of daysFrom(s.from, s.to)) { if (s.open) now.get(id).delete(d); else now.get(id).add(d); }
        const held = [...now.values()].reduce((n, set) => n + [...set].filter(d => d >= from).length, 0); report.held += held;
        log('[onsale] member ' + me.id + (dry ? ' looked at' : ' kept') + ' multi-unit ' + m.id + ': ' + units.length + ' units, ' + m.parked.length + ' waiting, read to ' + seen + ', kept to ' + end + '; ' + steps.filter(s => !s.open).length + ' ranges to close (' + steps.filter(s => !s.open).reduce((n, s) => n + nightsIn(s.from, s.to), 0) + ' nights), ' + steps.filter(s => s.open).length + ' to open (' + steps.filter(s => s.open).reduce((n, s) => n + nightsIn(s.from, s.to), 0) + ' nights); ' + held + ' nights held closed'
          + units.map((u, i) => '\n[onsale]   unit ' + u.id + ': ' + read[i].taken.size + ' nights taken, ' + read[i].mine.size + ' its own' + steps.filter(s => s.unit === u.id).slice(0, 12).map(s => ', ' + (s.open ? 'open ' : 'close ') + s.from + ' to ' + s.to).join('')).join(''));
      } catch (e) { if (e.silent) { report.notes.push(String(e.message).slice(0, 160)); break; } report.notes.push(inert(m.t) + ': ' + String(e && e.message || e).slice(0, 160)); if (tried.lost) break; }
    }
    // what is kept no more: every night the check closed there is opened, and the unit taken from under @OneUnitOnSale
    for (const u of letGo) {
      try {
        const h = await handOf(u); if (!h.way) throw new Say(h.why);
        const from = u.day, r = await nightsOf(list, h, from, plus(from, Math.max(1, Math.floor(KEPT.far)))); if (!r) throw new Say(Sx('SayDoesNotGiveTheCalendarOfThisHomeJustNowNothi7ldw', "{} does not give the {calendar} of this home just now. Nothing was changed", h.way.app));
        const did = []; let whole = true; try { for (const s of ranges(r.mine).map(x => ({ ...x, open: true }))) { if (await send(h, u, s)) did.push(s); else whole = false; } } finally { await wrote(h, u, null, did); }
        if (whole) { if (!dry) await together(pool, run => mench.takeBack(run, site.id, me.id, on.get(u.id))); report.freed.push(inert(u.t)); }
        log('[onsale] member ' + me.id + (dry ? ' would let' : ' let') + ' unit ' + u.id + ' go: ' + did.length + ' ranges opened' + (whole ? '' : ', the rest at the next run'));
      } catch (e) { if (e.silent) { report.notes.push(String(e.message).slice(0, 160)); break; } report.notes.push(inert(u.t) + ': ' + String(e && e.message || e).slice(0, 160)); }
    }
    return report;
  }
  // what a check did, or would do, in a line; '' where nothing
  const did = r => [r.closed ? (Math.floor(KEPT.open) > 1 ? Sx('SayNightsClosedOnUnitsSoThatUnitsOfEachMultiUni35le', "{} nights closed on {} units, so that {} units of each {multi-unit} are on sale at a time", r.closed, r.closedOn, Math.floor(KEPT.open)) : Sx('SayNightsClosedOnUnitsSoThatOneUnitOfEachMultiU6gtx', "{} nights closed on {} units, so that one unit of each {multi-unit} is on sale at a time", r.closed, r.closedOn)) : '',
    r.opened ? Sx('SayNightsOpenedAgainOnUnits5g50', "{} nights opened again on {} units", r.opened, r.openedOn) : '', r.freed.length ? Sx('SayKeptToOneUnitOnSaleNoMore4m8n', "kept to one unit on sale no more: {}", r.freed.join(', ')) : '', r.left ? Sx('SayChangesLeftForTheNextRun1aej', "{} changes left for the next run", r.left) : ''].filter(Boolean).join('; ');
  // what a loop's run says of the check: found (nights were closed or opened, a unit let go) and trouble
  async function loopRun(site, me, loop, bookings = null) {
    try { const r = await check(site, me, { bookings }); if (r.trouble) return { found: [], trouble: r.trouble }; const said = did(r); return { found: said ? [said] : [], trouble: r.notes.slice(0, 6) }; }
    catch (e) { if (e && e.again) throw e; return { found: [], trouble: [Sx('SayTheUnitsOnSaleWereNotLookedAt87bm', "the units on sale were not looked at: {}", String(e && e.message || e).slice(0, 160))] }; }
  }
  return { check, did, loopRun };
};
Object.assign(module.exports, { plan, until, ranges });
