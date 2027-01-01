// App 7703989 on mench.com: Unassign (@Unassign).
/* Unassign: "Create a new loop that runs every 1 hour. It looks for all the reservations that I have connected and tries to
   find the reservations on Guesty that are unassigned, which could only happen to the parent of multi-units ... reservations
   should never be assigned to [the parent] because they only should be assigned to the child units. If they are assigned to
   the parent unit, that means they're parked there, waiting for them to be assigned to the child unit. We want to have a new
   app called Unassign ... show all the unassigned reservations currently. The loop every hour is also going to search
   explicitly to see if there are any reservations, and it's going to put them in the unassigned, mapping them to unassigned
   ... If it's detecting anything, it's going to create a new task, and that new task should be assigned to the administrator
   of that project to deal with that unassigned."

   On Mench:
     @Unassigned      the list: each booking parked on a multi-unit is placed under it (an include link, written as whoever
                      runs the check), and taken off (the link taken back) once it is given a unit, cancelled, or over
     @WaitingListings the listings that are no home, but where bookings wait for one: each that stands there, and each that wears a
                      tag which does. A booking on one of them is parked as one on a multi-unit is (waitsAt, apps/3900176.js)
     a loop that references @Unassigned runs the check every time it runs (server.js, loopRun); its writer's
                      reservations are the ones looked through
     a task           one for each booking parked, given to the administrators of the space whose connection brought it
                      in: it references the booking, its multi-unit and @Unassigned, is due the day the guest arrives, and
                      answers the loop. Finished by the check once the booking has a unit; cancelled if it is cancelled
                      or its stay ends while parked

   The check, every run:
     1. the writer's bookings, as Mench holds them (Guesty tells Mench of a change within seconds, and every booking is
        read whole every two hours): those still to come or under way that name a multi-unit and none of its units, or a listing where they wait
     2. each of those, and each already on the list, is read again from Guesty now (pms.reread), so what the list says is
        what Guesty says at this moment, not what was last heard
     3. the list is set to what that shows, and the tasks follow */
'use strict';
const mench = require('../interactions');
const together = require('../together'), given = require('../given');
const Sx = require('../say');
const { refused } = require('../rights');

const N = Number;
const { INCLUDE, REMOVAL, MENTION, LISTED_INTENT: LISTED } = require('../ids');
const READS = require('../numbers')({ most: 'ReservationsReadAgainAtOnce' });                                     // bookings read again from their PMS in one run, at the most
// words that came from a PMS (a guest's name, a listing's), made inert: a sign before a name keeps a zero-width space after
// it, so no word of theirs becomes a reference in a task
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');
// what became of a booking taken off the list, and what its task becomes: [the task's state, the comment]
function closing(x) {
  if (x.state === 'assigned') return ['Finished', Sx('SayAssignedItIsOnNowTheHourlyCheckTookItOffUnas1cti', "Assigned: it is on {} now. The hourly check took it off {Unassigned}.", x.unit ? inert(x.unit.t) : Sx('SayAUnit6ley', "a unit"))];
  if (x.state === 'cancelled') return ['Cancelled', Sx('SayTheReservationIsNowSoThereIsNothingToAssign144c', "The {reservation} is {} now, so there is nothing to assign.", x.status || Sx('SayCancelled6u8f', "cancelled"))];
  if (x.state === 'ended') return ['Cancelled', x.multi && x.multi.waits ? Sx('SayItsStayEndedOnAndItWasNeverMovedToAHome84cn', "Its stay ended on {} and it was never moved to a home.", x.out || '') : Sx('SayItsStayEndedOnWhileItWasStillOnTheMultiUnit6lfn', "Its stay ended on {} while it was still on the {multi-unit}.", x.out || '')];
  return ['Cancelled', Sx('SayTheReservationIsNoLongerBroughtInFromItsPMS4h7f', "The {reservation} is no longer brought in from its {PMS}.")];
}
const became = x => x.state === 'assigned' ? Sx('SayAssigned1gna', "assigned") : x.state === 'cancelled' ? Sx('SayCancelled6u8f', "cancelled") : x.state === 'ended' ? Sx('SayEnded9shx', "ended") : Sx('SayGone8lmf', "gone");

module.exports = ({ q, pool, pub, pms, spacesApp, portfolio, tasks, born, bosses = async () => [], can = async () => true, log = () => {} }) => {
  const Say = pub.Say;
  async function ids() { const k = await born.idsOf(q, ['Unassigned', 'todo', 'DueDate', 'Loops']); return { list: N(k.unassigned) || 0, todo: N(k.todo) || 0, due: N(k.duedate) || 0, loops: N(k.loops) || 0 }; }

  // the bookings on the list now: booking id → the link that places it
  async function listed(k) {
    return new Map((await mench.links(q, { entity_in: k.list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'id, entity_out', 'id')).map(r => [N(r.entity_out), N(r.id)]));
  }
  // the task of each booking: the newest task of `me` that references the booking and @Unassigned, by booking id
  async function tasksOf(k, me, bookingIds) {
    if (!bookingIds.length || !k.todo) return new Map();
    const rows = await q(`SELECT DISTINCT ON (b.entity_in) b.entity_in AS booking, p.hashtag FROM mench.active_intents p
        JOIN mench.active_links b ON b.intent_in = p.id AND b.entity_type = $4 AND b.entity_in = ANY($3::bigint[]) AND b.intent_out IS NULL AND b.entity_out IS NULL
      WHERE p.body IS NOT NULL AND ($1::bigint = 0 OR p.entity_creator = $1)
        AND EXISTS (SELECT 1 FROM mench.active_links u WHERE u.intent_in = p.id AND u.entity_in = $2 AND u.intent_out IS NULL AND u.entity_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $5 AND t.intent_out IS NULL AND t.entity_out IS NULL)
      ORDER BY b.entity_in, p.id DESC`, [me ? me.id : 0, k.list, bookingIds, MENTION, k.todo]);
    return new Map(rows.map(r => [N(r.booking), r.hashtag]));
  }
  // the spaces of the member, and who administers each: connection id → [{ space, admins: [{ id, handle }] }]
  async function spacesByConnection(me) {
    const all = await spacesApp.mine(me), every = new Set((await bosses()).map(N)), out = new Map(), up = t => all.find(x => x.id === t.up);
    for (const p of all) {
      if (!p.connections.length) continue;
      // its administrators, or those of the nearest space above it that names some; a space that names none is run by those
      // of its members who may run every space (rights.js); failing those, by whoever runs the check
      let heads = []; for (let t = p; t && !heads.length; t = t.closed ? null : up(t)) heads = t.members.filter(m => m.role === 'admin');
      if (!heads.length) heads = p.members.filter(m => every.has(N(m.id)));
      if (!heads.length) heads = [{ id: me.id, handle: me.handle }];
      const x = { space: { id: p.id, handle: p.handle, name: p.name }, admins: heads.map(m => ({ id: N(m.id), handle: m.handle })) };
      for (const c of p.connections) for (const id of [c.id, ...(c.kin || [])].map(N)) { if (!out.has(id)) out.set(id, []); if (!out.get(id).some(y => y.space.id === x.space.id)) out.get(id).push(x); }
    }
    return out;
  }
  const whoFor = (byConn, x) => {
    const ps = [...new Map(x.keepers.flatMap(c => byConn.get(N(c)) || []).map(p => [p.space.id, p])).values()];
    return { spaces: ps.map(p => p.space), admins: [...new Map(ps.flatMap(p => p.admins).map(a => [a.id, a])).values()] };
  };

  // The check: the list made to say what Guesty holds now, and the tasks kept with it. As `me`, for `me`'s bookings.
  async function check(site, me, { loop = '' } = {}) {
    const k = await ids(), report = { parked: 0, placed: [], taken: [], tasks: [], closed: [], reread: null, notes: [] };
    if (!k.list) return { ...report, trouble: [Sx('SayUnassignedIsNotOnMenchYet7sg0', "{@Unassigned} is not on {Mench} yet")] };
    if (!(await can(me.id))) return { ...report, trouble: [refused()] };
    const on = await listed(k);
    const first = await portfolio.parked(me, { wait: 90000, also: [...on.keys()] });
    if (!first) return { ...report, trouble: [Sx('SayTheReservationsWereStillBeingReadTheNextRunL49z2', "the {reservations} were still being read: the next run looks again")] };
    // 2. read again from Guesty now: those parked and those on the list, the soonest first
    const ask = [...new Map([...first.rows, ...[...first.also.values()].filter(x => x.state !== 'gone')].map(x => [x.id, x])).values()]
      .sort((a, b) => (a.in || '').localeCompare(b.in || '')).slice(0, READS.most);
    try { report.reread = await pms.reread(me, 'Reservations', ask.map(x => ({ id: x.id, code: x.code }))); }
    catch (e) { report.notes.push(Sx('SayTheReservationsWereNotReadAgainFromTheirPMSM81b5', "the {reservations} were not read again from their {PMS} ({}): {Mench}'s copy was used", String(e && e.message || e).slice(0, 100))); }
    const now = report.reread && report.reread.read ? await portfolio.parked(me, { wait: 30000, also: [...on.keys()] }) : first;
    const at = now || first, gone = new Set((report.reread && report.reread.gone) || []);
    const parked = at.rows.filter(x => !gone.has(x.id));
    report.parked = parked.length;
    // 3. the list: what is parked is placed under @Unassigned; what is on it and no longer parked is taken off
    const byConn = await spacesByConnection(me), want = new Set(parked.map(x => x.id));
    const off = [...on.entries()].filter(([id]) => !want.has(id)).map(([id, link]) => ({ link, x: gone.has(id) ? { id, state: 'gone' } : at.also.get(id) || { id, state: 'gone' } }));
    const add = parked.filter(x => !on.has(x.id));
    // a booking another member's check placed, and this member does not read, is theirs to take off
    const mine = off.filter(o => o.x.state !== 'gone' || gone.has(o.x.id));
    if (add.length || mine.length) {
      await together(pool, async run => {
        for (const x of add) { await mench.write(run, site.id, me.id, INCLUDE, { entity_in: k.list, entity_out: x.id }); report.placed.push(x); }
        for (const o of mine) { await mench.takeBack(run, site.id, me.id, o.link); report.taken.push(o.x); }
      });
    }
    // the tasks: one for each booking parked that has none open; one taken off is finished or cancelled
    const had = await tasksOf(k, me, [...new Set([...parked.map(x => x.id), ...report.taken.map(x => x.id)])]);
    const stateOf = async tag => { const t = tag ? await tasks.one(site, me, tag).catch(() => null) : null; return t && t.hashtag ? (t.state || 'Pending') : ''; };
    for (const x of report.taken) {
      const tag = had.get(x.id), state = await stateOf(tag);
      if (!tag || !state || ['Finished', 'Cancelled'].includes(state)) continue;
      const [to, why] = closing(x);
      try { await tasks.comment(site, me, { task: tag, text: why }); await tasks.setState(site, me, { task: tag, state: to }); report.closed.push({ hashtag: tag, state: to, booking: x.h || '' }); }
      catch (e) { report.notes.push(to === 'Finished' ? Sx('SayWasNotSetToFinished9ruc', "#{} was not set to {Finished}: {}", tag, String(e && e.message || e).slice(0, 100)) : Sx('SayWasNotSetToCancelled689s', "#{} was not set to {Cancelled}: {}", tag, String(e && e.message || e).slice(0, 100))); }
    }
    const fields = new Map((await mench.entities(q, { id: [k.list, k.due].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));
    const listH = fields.get(k.list) || 'Unassigned', dueH = fields.get(k.due) || 'DueDate';
    const pages = await pms.listingPages(me, 'Reservations', parked.map(x => x.id), 'Reservations').catch(() => new Map());
    for (const x of parked) {
      const tag = had.get(x.id), state = await stateOf(tag);
      if (tag && state && !['Finished', 'Cancelled'].includes(state)) continue;      // asked for already, and not done
      const who = whoFor(byConn, x), guest = inert(x.guest) || x.code || Sx('SayAGuest', "{A guest}"), multi = inert(x.multi ? x.multi.t : '');
      const page = pages.get(x.id);
      const inPms = page ? page.pms : Sx('SayItsPMS1vmy', "its {PMS}"), waits = !!(x.multi && x.multi.waits);      // (parked on a multi-unit, or on a listing that is no home)
      const text = [waits ? Sx('SayFindAHomeFor3ts7', "Find a home for {}", guest) : Sx('SayAssignToAUnitOf9w8x', "Assign {} to a unit of {}", guest, multi),
        waits ? Sx('SayIsBookedFromToButTheReservationStandsOnWhere2f9b', "{} ({}) is booked from {} to {}, but the {reservation} stands on {}, where {reservations} wait for a home. Move it to a home in {}: the hourly check then finishes this {task}.", guest, x.code || Sx('SayNoCode582z', "no code"), x.in || '?', x.out || '?', multi, inPms)
          : Sx('SayIsBookedAtToButTheReservationIsHeldOnTheMult56sx', "{} ({}) is booked at {}, {} to {}, but the {reservation} is held on the {multi-unit} itself rather than on one of its {} units. Give it a unit in {}: the hourly check then finishes this {task}.",
          guest, x.code || Sx('SayNoCode582z', "no code"), multi, x.in || '?', x.out || '?', x.multi ? x.multi.units : '', inPms),
        ...(page ? [page.url] : []), '',
        '@' + x.h, ...(x.multi ? ['@' + x.multi.h] : []), '@' + listH, '@' + dueH + ' ' + (x.in && x.in > x.day ? x.in : x.day),      // (its day of today is the one at that home)
        ...who.admins.map(a => given.now.mark + a.handle), ...(loop ? ['+#' + String(loop).replace(/^#/, '')] : [])].join('\n');
      try {
        const made = await tasks.create(site, me, { text, private: true, importing: true });
        report.tasks.push({ hashtag: made.hashtag, booking: x.h, to: who.admins.map(a => a.handle), spaces: who.spaces.map(p => p.handle) });
      } catch (e) { report.notes.push(Sx('SayNoTaskWasMadeFor66hw', "no {task} was made for {}: {}", x.code || x.h, String(e && e.message || e).slice(0, 100))); }
    }
    log('[unassign] member ' + me.id + ' checked: ' + parked.length + ' parked, ' + report.placed.length + ' placed, ' + report.taken.length + ' taken off, ' + report.tasks.length + ' tasks made, ' + report.closed.length + ' closed'
      + (report.reread ? ', ' + report.reread.read + ' read again from the PMS (' + report.reread.changed + ' changed, ' + report.reread.gone.length + ' gone)' : ''));
    return report;
  }
  // what a loop's run says of the check: found (something was placed, taken off, asked or closed) and trouble
  async function loopRun(site, me, loop) {
    try {
      const r = await check(site, me, { loop: loop.hashtag });
      if (r.trouble) return { found: [], trouble: r.trouble };
      const found = [];
      if (r.placed.length) found.push(Sx('SayReservationsWithNoHomeYetPlacedUnderUnassign4f6k', "{Reservations} with no home yet, placed under {@Unassigned}: {}", r.placed.map(x => x.code || x.h).join(', ')));
      if (r.taken.length) found.push(Sx('SayTakenOffUnassigned2wy9', "Taken off {@Unassigned}: {}", r.taken.map(x => (x.code || x.h || x.id) + ' (' + became(x) + ')').join(', ')));
      if (r.tasks.length) found.push(Sx('SayTasksMade231h', "{Tasks} made: {}", r.tasks.map(t => '#' + t.hashtag).join(', ')));
      if (r.closed.length) found.push(Sx('SayTasksClosed155c', "{Tasks} closed: {}", r.closed.map(t => t.state === 'Finished' ? Sx('SayFinished7g44', "#{} ({Finished})", t.hashtag) : Sx('SayCancelled2bgh', "#{} ({Cancelled})", t.hashtag)).join(', ')));
      return { found, trouble: r.notes.slice(0, 6) };
    } catch (e) { return { found: [], trouble: [Sx('SayTheUnassignedReservationsWereNotChecked9wpg', "the unassigned {reservations} were not checked: {}", String(e && e.message || e).slice(0, 160))] }; }
  }

  // GET /api/unassign: the bookings on the list the member reads, each with its guest, dates, multi-unit, task and its PMS's page
  async function page(me) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!k.list) return { ok: true, ready: false, rows: [] };
    const on = await listed(k), keepers = new Set((await portfolio.keepersOf(me)).map(N));
    if (!keepers.size) return { ok: true, ready: true, rows: [], waiting: [], loops: [] };      // no connection to read: nothing here is theirs, the loops that keep the list and what they last said included
    const seen = await portfolio.parked(me, { wait: 8000, also: [...on.keys()] });
    if (!seen) return { ok: true, ready: true, loading: true, rows: [], loops: await loopsOf(k) };
    const rows = [...on.keys()].map(id => seen.also.get(id)).filter(x => x && x.state === 'parked' && x.keepers.some(c => keepers.has(c)));      // (one given a unit since is no longer waiting, though the next check takes it off the list)
    const when = new Map((await mench.links(q, { with: { c: 'id' }, id: rows.map(x => on.get(x.id)) }, 'l.entity_out, c.time, l.entity_creator AS creator')).map(r => [N(r.entity_out), r.time]));
    const tks = await tasksOf(k, null, rows.map(x => x.id)), pages = await pms.listingPages(me, 'Reservations', rows.map(x => x.id), 'Reservations').catch(() => new Map());
    const states = new Map(await Promise.all([...new Set(tks.values())].map(async tag => { const t = await tasks.one(null, me, tag).catch(() => null); return [tag, t && t.hashtag ? { state: t.state || 'Pending', people: (t.people || []).map(p => p.name || p.handle).slice(0, 3) } : null]; })));
    const out = rows.sort((a, b) => (a.in || '').localeCompare(b.in || '')).map(x => {
      const tag = tks.get(x.id), t = tag ? states.get(tag) : null, pg = pages.get(x.id);
      return { h: x.h, guest: x.guest, code: x.code, in: x.in, out: x.out, status: x.status, channel: x.channel, guests: x.guests, state: x.state, multi: x.multi, unit: x.unit,
        since: when.get(x.id) || null, task: tag && t ? { hashtag: tag, ...t } : null, pms: pg ? { url: pg.url, name: pg.pms } : null };
    });
    // bookings parked now that the list does not hold yet (between two runs of the loop): said apart, so the page never hides one
    const waiting = seen.rows.filter(x => !on.has(x.id) && x.keepers.some(c => keepers.has(c))).map(x => ({ h: x.h, guest: x.guest, code: x.code, in: x.in, out: x.out, multi: x.multi }));
    return { ok: true, ready: true, rows: out, waiting, loops: await loopsOf(k), may: await can(me.id) };
  }
  // the loops that keep the list: each with when it last ran and what that run came to
  async function loopsOf(k) {
    const run = N(await born.idOf(q, 'LoopRun').catch(() => 0)), kinds = N(await born.idOf(q, 'LoopViewKinds').catch(() => 0));
    const rows = await mench.intents(q, { body: mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links u WHERE u.intent_in = p.id AND u.entity_in = :list AND u.intent_out IS NULL AND u.entity_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = :loops AND s.intent_out IS NULL AND s.entity_out IS NULL)', given: { list: k.list, loops: k.loops } }, 'p.id, p.hashtag, (SELECT l.value FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :loops AND l.intent_out IS NULL AND l.entity_out IS NULL ORDER BY l.id DESC LIMIT 1) AS every', 'p.id', 5);
    return Promise.all(rows.map(async r => {
      const [last] = run ? await mench.links(q, { with: { c: 'id', u: 'entity_out' }, intent_out: r.id, entity_type: LISTED, if: `(l.entity_out = :run OR l.entity_out IN (SELECT k.entity_out FROM mench.active_links k WHERE k.entity_in = :kinds AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL))`, given: { run, kinds } }, 'c.time, l.value, CASE WHEN l.entity_out <> :run THEN u.name END AS state', 'l.id + 0 DESC', 1) : [];      // (how the run stands, by the name of the list its view stands on)
      return { hashtag: r.hashtag, every: r.every || '', last: last ? { time: last.time, said: [last.state, last.value].filter(Boolean).join(': ').slice(0, 300) } : null };
    }));
  }
  // POST /api/unassign { do: 'check' }: the check, now, by hand
  async function act(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (body.do !== 'check') throw new Say(Sx('SayUnknownAction', "Unknown action"));
    const r = await check(site, me);
    if (r.trouble) throw new Say(r.trouble[0]);
    return { ok: true, parked: r.parked, placed: r.placed.length, taken: r.taken.length, tasks: r.tasks.length, closed: r.closed.length, notes: r.notes };
  }
  // the number on its tab, which stands in Reservations only while it is above zero: the bookings parked at this moment that the member reads, whether or not a check has listed them yet.
  // While the bookings are still being read, those on the list
  async function count(me) {
    if (!me) return 0;
    const k = await ids(); if (!k.list) return 0;
    const keepers = (await portfolio.keepersOf(me)).map(N); if (!keepers.length) return 0;
    const now = await portfolio.parked(me, { wait: 3000 }); if (now) return now.rows.filter(x => x.keepers.some(c => keepers.includes(c))).length;
    const [r] = await mench.links(q, { entity_in: k.list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true, if: 'EXISTS (SELECT 1 FROM mench.active_links c WHERE c.entity_out = l.entity_out AND c.entity_creator = ANY(:keepers::bigint[]) AND c.intent_in IS NULL AND c.intent_out IS NULL)', given: { keepers } }, 'count(*) AS n');
    return N(r.n);
  }
  return { check, loopRun, page, act, count };
};
require('../numbers').live(module.exports, { inert, closing, get MOST() { return READS.most; } });
