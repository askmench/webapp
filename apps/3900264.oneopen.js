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

   The check:
     1. The calendar of each active unit of these multi-units is read from the PMS at that moment, from today there to as far as one request reaches. A night is taken where anything but this check closes it:
        somebody stays, an owner does, a person closed it, a rule did. It is the check's own where it is closed by hand with a line that names @OneUnitOnSale by its number: by that line its nights are known, and no
        other night is ever opened.
     2. One home can be listed more than once, and a rule of the PMS then carries what closes one listing over to the other, a block set by hand too. So:
          the same home   Units that share their nights (a rule keeps their calendars in step, or a member says they are one home) are one home here, whichever multi-unit each is a unit of: open together or
                          closed together, and the multi-units they belong to are gone through together. Otherwise each side would wait for the other to open, and neither would.
          its echo        A night that is closed on a unit only because a block on one of these units was carried over says nothing of its own: what that unit's own calendar says is what counts.
          left alone      A unit that shares its nights with a listing this check does not keep (a home that is also sold by itself) is never closed: closing it would close that listing too. It is the first to
                          be on sale, so that the others can be closed.
     3. A reservation that waits on a multi-unit for a unit is given a home to wait for: one that is free on all its nights, which stays open for them. Where none is, one more stays open on each of its nights.
     4. For each night up to the months that are kept, and each multi-unit in turn: of its homes that are free, those stay open that are open for another multi-unit already or are left alone, and beside them the
        first as they are listed, until so many are on sale as Mench says: so the first unit is sold first, and then the next. Every other listing that is free is closed. Further ahead nothing is closed, and what
        the check closed there is opened.
     5. What that asks of the PMS is sent a range of nights at a time, the openings first, so that never fewer units are on sale than are meant to be. The first nights closed in a run are read again at once: where
        the PMS did not keep their line, they are opened and nothing more is closed, since nights the check cannot tell from a person's it could never open again. Each unit's changes are written on Mench as every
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
/** Which of these are one home: what is tied to one another, and to what that is tied to. ids: all of them, as they are listed; ties: [[one, another]] → a function from each to the first of its home */
function homes(ids, ties) {
  const up = new Map(ids.map(id => [id, id])), at = new Map(ids.map((id, i) => [id, i])), of = id => { let x = id; while (up.get(x) !== x) x = up.get(x); up.set(id, x); return x; };
  for (const [a, b] of ties) if (up.has(a) && up.has(b)) { const [x, y] = [of(a), of(b)].sort((p, r) => at.get(p) - at.get(r)); if (x !== y) up.set(y, x); }
  return of;
}

/** What has to change at the PMS so that of each multi-unit only so many homes are on sale for a night.
    multis: [{ id, units: [{ id, home: the one it is with every listing it shares its nights with, fixed: it is never closed, taken, mine, echo: Set(day) }] as they are listed, parked: [{ in, out }] the reservations that
    wait for a unit, the soonest first }], in the order they are gone through; days: the nights that are kept; beyond: the nights read after them; keep: how many stay on sale.
    → [{ unit, open, from, to: the first day after }], the openings first. Pure */
function plan({ multis, days, beyond = [], keep = 1 }) {
  const all = multis.flatMap(m => m.units), listed = new Map(); for (const u of all) listed.set(u.home, [...(listed.get(u.home) || []), u]);
  const shut = (p, d) => listed.get(p).some(u => u.taken.has(d)), pinned = p => listed.get(p).some(u => u.fixed);      // (a home is free for a night where none of its listings is taken)
  const order = new Map(multis.map(m => [m.id, [...new Set([...m.units.filter(u => pinned(u.home)), ...m.units].map(u => u.home))]]));      // (what is left alone goes first)
  const waits = new Map(), more = new Map(multis.map(m => [m.id, new Map()])), held = (p, d) => (waits.get(p) || new Set()).has(d), openAt = (m, p, d) => m.units.every(u => u.home !== p || !u.mine.has(d));
  for (const m of multis) for (const b of m.parked || []) {
    const nights = days.filter(d => d >= b.in && d < b.out); if (!nights.length) continue;
    const fits = order.get(m.id).filter(p => nights.every(d => !shut(p, d) && !held(p, d))), p = fits.find(x => nights.every(d => openAt(m, x, d))) ?? fits[0];      // (one that is open already before one that has to be opened)
    if (p !== undefined) { if (!waits.has(p)) waits.set(p, new Set()); for (const d of nights) waits.get(p).add(d); } else for (const d of nights) more.get(m.id).set(d, (more.get(m.id).get(d) || 0) + 1);
  }
  const want = new Map(all.map(u => [u.id, { open: [], close: [] }]));
  for (const d of days) {
    const waited = new Set([...waits].filter(([p, on]) => on.has(d) && !shut(p, d)).map(([p]) => p)), on = new Set(waited);
    for (const m of multis) {
      const free = order.get(m.id).filter(p => !shut(p, d) && !waited.has(p)), sale = free.filter(p => on.has(p) || pinned(p)), need = Math.max(1, Math.floor(keep)) + (more.get(m.id).get(d) || 0);
      for (const p of [...sale, ...free.filter(p => !on.has(p) && !pinned(p)).slice(0, Math.max(0, need - sale.length))]) on.add(p);
    }
    for (const u of all) { if (u.taken.has(d)) continue;
      if (on.has(u.home) || u.fixed) { if (u.mine.has(d)) want.get(u.id).open.push(d); } else if (!u.mine.has(d) && !u.echo.has(d)) want.get(u.id).close.push(d); }      // (what a block carried over holds closed already needs no block of its own)
  }
  for (const d of beyond) for (const u of all) if (u.mine.has(d) && !u.taken.has(d)) want.get(u.id).open.push(d);
  const of = open => all.flatMap(u => ranges(want.get(u.id)[open ? 'open' : 'close']).map(r => ({ unit: u.id, open, ...r })));
  return [...of(true), ...of(false)];
}

/** q, pool: Mench. pms, rebook: how a PMS is changed, and through which connection a member may (apps/3900164.js, apps/3900264.change.js). portfolio: what a member's connections brought in (apps/3900176.js). born: an entity by its birth.
    host(site): the address the line of a night names. pause(ms): a wait @param {any} x */
module.exports = ({ q, pool, pms, rebook, portfolio, born, Say = Error, host = () => '', log = () => {}, pause = ms => new Promise(done => { const t = setTimeout(done, ms); if (t.unref) t.unref(); }) }) => {
  const ids = async () => N((await born.idsOf(q, ['OneUnitOnSale'])).oneunitonsale) || 0;
  // the units nights are held closed on: unit → the link that says so
  const kept = async list => new Map((await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'id, entity_out', 'id')).map(r => [N(r.entity_out), N(r.id)]));
  // The line on a night the check closed: by the number of @OneUnitOnSale in it, which never changes, the check knows its own nights, whatever the words beside it say by then
  const noteOf = (site, list) => Sx('SayOneUnitOnSaleAtATimeMenchClosedThisNightAndO2oy4', "One unit on sale at a time: {Mench} closed this night, and opens it by itself") + ' ' + [host(site), '@' + list].filter(Boolean).join('/'), isOwn = (list, note) => new RegExp('@' + list + '(?!\\d)').test(String(note || ''));
  /* A unit's nights as its PMS holds them at this moment, from `from` to before `to`. taken, mine: Set(day). echo: the nights that are closed here because a block on one of the units that are kept was carried over, and
     from: those units. outside: a block of a listing that is none of them was carried over here. to: the first day its calendar did not give. null where it gives none, or not whole from that day on.
     units(its id at the PMS): which of the units that are kept a listing is, or 0 */
  async function nightsOf(list, h, from, to, units = () => 0) {
    const all = h.way.does.holds ? await rebook.said(h.way, () => h.way.does.holds(h.client, h.id, from, to)) : null, rows = all ? all.list : h.way.does.holds ? null : await rebook.said(h.way, () => h.way.does.taken(h.client, h.id, from, to));
    if (!rows || (all && (!all.nights || all.from !== from || nightsIn(all.from, all.to) !== all.nights))) return null;      // (a calendar with a night missing is not taken for one that is free)
    const out = { taken: new Set(), mine: new Set(), echo: new Set(), from: new Set(), outside: false, to: all ? [all.to, to].sort()[0] : to };
    for (const x of rows) {
      if (x.why === 'hand' && isOwn(list, x.note)) out.mine.add(x.day);
      else if (x.why === 'linked' && !x.booking && x.of) { const v = units(x.of); if (v) { out.echo.add(x.day); out.from.add(v); } else { out.taken.add(x.day); out.outside = true; } }
      else out.taken.add(x.day);
    }
    return out;
  }
  const sends = async (h, range, open, note) => rebook.said(h.way, () => h.way.does.nights(h.client, h.id, { from: range.from, to: range.to, open, reason: open ? undefined : (h.way.reasons || {}).hold, why: note }));
  const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');      // (a listing's name is no reference)

  /* The check, as `me` and for what `me` reads. bookings: the reservations that changed, where it is done only if one of them is of a multi-unit that is kept (null: at a run, when what is kept no more is let go
     as well). dry: nothing is sent and nothing written.
     → { multis, units, closed, opened: nights, closedOn, openedOn: units, ranges: changes sent, held: nights it holds closed after it, freed: [units let go], left: changes that wait for the next run, notes, trouble? } */
  async function check(site, me, { bookings = null, dry = false } = {}) {
    const list = await ids(), touched = { true: new Set(), false: new Set() }, report = { multis: 0, units: 0, closed: 0, opened: 0, ranges: 0, held: 0, freed: [], left: 0, notes: [], get closedOn() { return touched.false.size; }, get openedOn() { return touched.true.size; } };
    if (!list) return { ...report, trouble: [Sx('SayOneUnitOnSaleIsNotOnMenchYet2vy0', "{@OneUnitOnSale} is not on {Mench} yet")] };
    const on = await kept(list), P = await portfolio.multis(me, { wait: 90000, also: [...on.keys()] });
    if (!P) { if (bookings) throw Object.assign(new Say(Sx('SayYourReservationsAreStillBeingReadTryAgainInA5ht4', "Your {reservations} are still being read. Try again in a minute")), { again: true }); return { ...report, trouble: [Sx('SayTheListingsWereStillBeingReadTheNextRunLooks6l9k', "the {listings} were still being read: the next run looks again")] }; }
    const world = P.rows.filter(m => m.exempt === true && m.units.some(u => u.active)), only = bookings ? new Set(P.of(bookings)) : null, seed = only && !world.some(m => only.has(m.id)) ? [] : world;      // (a reservation of one of them: all of them are gone through, since which of them share a home is only known for sure once their calendars are read)
    const letGo = only ? [] : [...on.keys()].map(id => P.units.get(id)).filter(u => { const m = u && u.multi ? P.rows.find(x => x.id === u.multi) : null; return u && !(m && m.exempt !== false); });      // (exempt, or not known: kept as it is)
    if (!only) for (const m of P.rows.filter(x => x.exempt === null && x.units.some(u => on.has(u.id)))) report.notes.push(Sx('SayItsLicensesAreNotReadSoNothingWasChangedTher4s2l', "{}: its {licenses} are not read, so nothing was changed there", inert(m.t)));
    if (!seed.length && !letGo.length) return report;
    const handOf = await rebook.hands(me), note = noteOf(site, list), left = { n: Math.max(0, Math.floor(KEPT.changes)) }, placed = new Set(on.keys()), tried = { sure: dry, lost: false };      // (sure: the PMS was seen to keep the line of a night this run closed; lost: it was seen not to)
    // every unit that is kept, with its multi-unit and the connection it is changed through; and which of them a listing is, by its id at that PMS
    const inside = new Map(world.flatMap(m => m.units.filter(u => u.active).map(u => [u.id, { u, m }]))), hands = new Map(), byPms = new Map();
    for (const { u } of seed.length ? inside.values() : []) { const h = await handOf(u); hands.set(u.id, h); if (h.way) byPms.set(h.way.id + ' ' + h.id, u.id); }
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
    // 1. the calendars of every multi-unit that is kept
    const read = new Map(), bad = new Set(), queue = [...seed], far = Math.max(1, Math.floor(KEPT.far)); let silent = false;
    while (queue.length && !silent) {
      const m = queue.shift(); if (read.has(m.id) || bad.has(m.id)) continue; const units = m.units.filter(u => u.active), nights = new Map();
      try {
        for (const u of units) { const h = hands.get(u.id); if (!h.way) throw new Say(h.why);
          const r = await nightsOf(list, h, m.day, plus(m.day, far), id => byPms.get(h.way.id + ' ' + id) || 0); if (!r) throw new Say(Sx('SayDoesNotGiveTheCalendarOfThisHomeJustNowNothi7ldw', "{} does not give the {calendar} of this home just now. Nothing was changed", h.way.app)); nights.set(u.id, r); }
        read.set(m.id, { m, units, nights });
        for (const u of units) for (const v of [...(u.tied || []), ...nights.get(u.id).from]) { const x = inside.get(v); if (x && x.m.id !== m.id) queue.push(x.m); }
      } catch (e) { bad.add(m.id); if (e.silent) { report.notes.push(String(e.message).slice(0, 160)); silent = true; } else report.notes.push(inert(m.t) + ': ' + String(e && e.message || e).slice(0, 160)); }
    }
    // (a multi-unit that shares a home with one whose calendar was not given is left as it is too: half of a home is not decided)
    const tiesOf = x => x.units.flatMap(u => [...(u.tied || []), ...x.nights.get(u.id).from].filter(v => inside.has(v) && v !== u.id).map(v => [u.id, v]));
    for (let more = true; more;) { more = false; for (const x of read.values()) if (!bad.has(x.m.id) && tiesOf(x).some(([, v]) => bad.has(inside.get(v).m.id) || !read.has(inside.get(v).m.id))) { bad.add(x.m.id); more = true; } }
    const set = silent ? [] : world.filter(m => read.has(m.id) && !bad.has(m.id)).map(m => read.get(m.id));
    if (set.length) {
      // 2. which listings are one home, and which are left alone
      const all = set.flatMap(x => x.units), home = homes(all.map(u => u.id), set.flatMap(tiesOf)), from = set.map(x => x.m.day).sort().pop(), seen = set.flatMap(x => [...x.nights.values()].map(r => r.to)).sort()[0], end = [until(from, KEPT.months), seen].sort()[0];
      const fixed = (x, u) => x.nights.get(u.id).outside || (u.tied || []).some(v => !inside.has(v) && v !== x.m.id);
      // 3. and 4. what that asks of the PMS, and 5. it is sent
      const steps = plan({ multis: set.map(x => ({ id: x.m.id, parked: x.m.parked, units: x.units.map(u => ({ id: u.id, home: home(u.id), fixed: fixed(x, u), ...x.nights.get(u.id) })) })), days: daysFrom(from, end), beyond: daysFrom(end, seen), keep: KEPT.open });
      const did = new Map(), failed = new Set(); report.multis += set.length; report.units += all.length;
      try {
        for (const s of steps) { const { u } = inside.get(s.unit); if (failed.has(u.id)) continue;
          try { if (await send(hands.get(u.id), u, s)) did.set(u.id, [...(did.get(u.id) || []), s]); }
          catch (e) { if (e.silent || tried.lost) throw e; failed.add(u.id); report.notes.push(inert(u.t) + ': ' + String(e && e.message || e).slice(0, 140)); } }
      } catch (e) { report.notes.push(String(e && e.message || e).slice(0, 200)); silent = true; }
      finally { for (const [id, list$] of did) await wrote(hands.get(id), inside.get(id).u, inside.get(id).m, list$); }      // (whatever was changed is written on Mench, where the run ends early too)
      for (const x of set) {
        const now = new Map(x.units.map(u => [u.id, new Set(x.nights.get(u.id).mine)])); for (const u of x.units) for (const s of did.get(u.id) || []) for (const d of daysFrom(s.from, s.to)) { if (s.open) now.get(u.id).delete(d); else now.get(u.id).add(d); }
        const held = [...now.values()].reduce((n, days) => n + [...days].filter(d => d >= from).length, 0), its = steps.filter(s => inside.get(s.unit).m.id === x.m.id), sum = open => its.filter(s => s.open === open).reduce((n, s) => n + nightsIn(s.from, s.to), 0); report.held += held;
        log('[onsale] member ' + me.id + (dry ? ' looked at' : ' kept') + ' multi-unit ' + x.m.id + ': ' + x.units.length + ' units, ' + x.m.parked.length + ' waiting, read to ' + seen + ', kept to ' + end + '; ' + its.filter(s => !s.open).length + ' ranges to close (' + sum(false) + ' nights), ' + its.filter(s => s.open).length + ' to open (' + sum(true) + ' nights); ' + held + ' nights held closed'
          + x.units.map(u => { const r = x.nights.get(u.id); return '\n[onsale]   unit ' + u.id + (home(u.id) !== u.id ? ', one home with ' + home(u.id) : '') + (fixed(x, u) ? ', left alone' : '') + ': ' + r.taken.size + ' nights taken, ' + r.mine.size + ' its own, ' + r.echo.size + ' carried over' + its.filter(s => s.unit === u.id).slice(0, 12).map(s => ', ' + (s.open ? 'open ' : 'close ') + s.from + ' to ' + s.to).join(''); }).join(''));
      }
    }
    // what is kept no more: every night the check closed there is opened, and the unit taken from under @OneUnitOnSale
    for (const u of silent ? [] : letGo) {
      try {
        const h = await handOf(u); if (!h.way) throw new Say(h.why);
        const r = await nightsOf(list, h, u.day, plus(u.day, far)); if (!r) throw new Say(Sx('SayDoesNotGiveTheCalendarOfThisHomeJustNowNothi7ldw', "{} does not give the {calendar} of this home just now. Nothing was changed", h.way.app));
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
Object.assign(module.exports, { plan, until, ranges, homes });
