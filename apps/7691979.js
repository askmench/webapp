// App 7691979 on mench.com: Task Mapper (@TaskMapper).
/* Task Mapper: "map all the tasks of the checkout cleaning jobs of all the reservations that have been imported by PMS
   connections that have Genie activated ... For all the active checkouts, we're going to show them at the top of the page with
   their corresponding tasks, so we can see the reservation. We can click on that. We can see the corresponding task on MENCH, and
   we can click on that. At the bottom, we will see the corresponding tasks that have been created and cancelled, perhaps for
   reservations that were either extended or cancelled ... In this view, we would audit ... and make sure everything is as
   expected, along with the dates that those tasks were created on MENCH for the corresponding checkouts."

   What it reads, for the member who opens it, and nothing it writes:
     the checkouts   every reservation of a listing Genie is on for (portfolio.js checkoutBook) that is booked and checks out
                     from today, by the clock where the home stands (zones.js), through the days asked for: 14 by default, as
                     far as the checkout sync makes tasks
     its task        a task (@todo) that references the reservation, as every task the checkout sync makes does (7691979.checkout.js);
                     where there is none, a task due that day that references the listing, or that is in the listing's
                     Cleaning Task Group and names the listing in its title or words, as one made by hand or imported does (the same
                     task the sync leaves as it is). Only tasks the member may read are named; one they may not is said to be
                     there, and nothing more of it
     how it stands   one of the states below, worked out from the reservation, the listing's cleaning fields and the task
     what changed    below the checkouts: every task that references a reservation and was cancelled, every open one whose
                     reservation no longer needs a cleaning (cancelled, or extended: the same guest checks in again that day at
                     that listing), and every open one that was first due on another day (its checkout moved)

   A checkout's state (said in words by the page):
     linked      a task references its reservation and is open, due that day             fine
     byhand      a task made by hand or imported is there for that room that day         fine
     done        its task is Finished                                                    fine
     extended    the guest stays on: there is no checkout to clean, and no open task     fine
     leftout     no task: the member's loop wants none after a stay like it (3904406.lines.js)   fine
     later       no task yet: it is further ahead than the loop makes them               fine
     notemplate  no task: the listing has no Cleaning Task Template                      fine (nothing asks for one)
     past        no task, and its cleaning time is already over today                   fine
     hidden      a task is there that the member may not open                            fine
     missing     no task, though the sync should have made one                           needs a look
     twice       more than one open task                                                 needs a look
     otherday    its open task is due on another day                                     needs a look
     elsewhere   its open task is for another home than the one its guest is at          needs a look
     dropped     its only task was cancelled, though the checkout still needs a cleaning  needs a look
     extendedopen the guest stays on, but a task is still open                           needs a look */
'use strict';
const mench = require('../ledger');
const ledgerOrder = require('../ledgerorder');
const zones = require('../zones');
const C = require('./7691979.checkout'), rules = require('../rules');
const N = x => Number(x) || 0;
const low = s => String(s || '').toLowerCase();
const MAY = require('../numbers')({ windows: 'DaysOfCheckoutsToChooseFrom' });
const LOOK = new Set(['missing', 'twice', 'otherday', 'elsewhere', 'dropped', 'extendedopen']);
// a task group as a listing's Cleaning Task Group names it (@CleanAtousa, or CleanAtousa), as 7691979.checkout.js reads it
const groupHandle = v => { const h = String(v || '').trim().replace(/^[;:_]?@/, '').split(/\s/)[0]; return /^[A-Za-z0-9_]{1,60}$/.test(h) ? h : ''; };
const dayOf = v => String(v || '').slice(0, 10);

module.exports = ({ q, portfolio, tasks, says = async () => ({}), now = Date.now }) => {
  async function page(site, me, { days } = {}) {
    const book = await portfolio.checkoutBook(me);
    if (!book) return { ok: true, loading: true };
    if (book.none) return { ok: true, none: true };
    const rule = await says(me), by = rule.by || {}, far = by.days || C.DAYS, asks = (key, is) => (rule.if || []).some(c => (c.key === 'goeson') === (key === 'goeson') && !rules.fits(c, is));      // what their loop asks of a stay before it needs a cleaning, and its own numbers
    // the days the page says it shows are the site's; each home goes by the clock where it stands
    const span = MAY.windows.includes(N(days)) ? N(days) : far, { site: own } = await zones.now(q), ms = now(), { today, end: to } = C.here(own, ms, span);
    const listings = new Map(book.listings.map(l => [l.id, Object.assign(l, C.here(l.zone || own, ms, span))]));
    // the task groups the listings name, by handle
    const named = [...new Set(book.listings.map(l => low(groupHandle(l.group))).filter(Boolean))];
    const groups = new Map(named.length ? (await mench.entities(q, { named }, 'id, handle')).map(u => [low(u.handle), N(u.id)]) : []);
    for (const l of book.listings) l.gid = groups.get(low(groupHandle(l.group))) || 0;
    // booked, and extended: the same guest checks in again at that home on the day they check out (7691979.checkout.js, plan)
    const booked = b => b.taken !== false;
    const homeOf = id => (listings.get(id) || {}).home || id, starts = new Map(), at = (t, b) => { const rooms = t.refs.filter(id => listings.has(id)).map(homeOf); return !rooms.length || rooms.includes(homeOf(b.listing)); };      // at: whether a task is for the home a reservation is at
     for (const b of book.bookings) if (booked(b) && b.gid) { const key = homeOf(b.listing) + ' ' + b.gid + ' ' + b.in; starts.set(key, [...(starts.get(key) || []), b.id]); }
    const staysOn = asks('goeson', { goeson: 1 }), extended = b => staysOn && booked(b) && !!b.gid && (starts.get(homeOf(b.listing) + ' ' + b.gid + ' ' + b.out) || []).some(id => id !== b.id), leftOut = b => asks('', { nights: C.nightsOf(b) });
    const byId = new Map(book.bookings.map(b => [b.id, b]));
    // the tasks: every one that references one of these reservations, and those due in the days shown that reference a listing or a task group
    const got = await tasks.mapped(me, { refs: book.bookings.map(b => b.id), near: [...listings.keys(), ...groups.values()], from: C.addDays(today, -1), to: C.addDays(to, 1) });
    const ofBooking = new Map(), hiddenOf = new Set();
    for (const t of got.tasks) for (const id of t.refs) if (byId.has(id)) ofBooking.set(id, [...(ofBooking.get(id) || []), t]);
    for (const h of got.hidden) for (const id of h.refs) if (byId.has(id)) hiddenOf.add(id);
    const linked = new Set([...ofBooking.values()].flat().map(t => t.id));
    const out = t => ({ hashtag: t.hashtag, title: t.title, time: t.time, author: t.author, due: t.due, start: t.start, firstDue: t.firstDue !== t.due ? t.firstDue : '', state: t.state, stateAt: t.stateAt, stateBy: t.stateBy, people: t.people });
    const bookingOut = b => ({ h: b.h, code: b.code, guest: b.guest, ch: b.ch, in: b.in, out: b.out, status: b.status });
    const listingOut = l => ({ t: l.title, parent: l.parent, template: l.template, group: l.group });

    // the checkouts, soonest first
    const rows = [];
    for (const b of book.bookings) {
      const l = listings.get(b.listing); if (!booked(b) || !b.out || b.out < l.today || b.out > l.end) continue;
      const here = t => at(t, b), all$ = (ofBooking.get(b.id) || []).slice().sort((x, y) => y.id - x.id);
      const mine = all$.some(here) ? all$.filter(here) : all$.filter(t => !t.closed);      // (one that references two reservations is the cleaning of the one at its own home, and one of a home its guest has left counts while it is open)
      // a task made by hand or imported for that room that day, where none references the reservation
      const byHand = mine.length ? [] : got.tasks.filter(t => !linked.has(t.id) && dayOf(t.due) === b.out && !t.closed
        && (t.refs.includes(b.listing) || (l.gid && t.refs.includes(l.gid) && l.title && low(t.title + '\n' + t.text).includes(low(l.title)))));
      const all = mine.length ? mine : byHand, open = all.filter(t => !t.closed), ext = extended(b);
      let state;
      if (ext) state = open.length ? 'extendedopen' : 'extended';
      else if (open.length > 1) state = 'twice';
      else if (open.length === 1) state = dayOf(open[0].due) && dayOf(open[0].due) !== b.out ? 'otherday' : !here(open[0]) ? 'elsewhere' : mine.length ? 'linked' : 'byhand';
      else if (all.some(t => t.state === 'Finished')) state = 'done';
      else if (leftOut(b)) state = 'leftout';
      else if (all.length) state = 'dropped';
      else if (hiddenOf.has(b.id)) state = 'hidden';
      else if (!l.template) state = 'notemplate';
      else if (b.out > C.addDays(l.today, far)) state = 'later';
      else if (l.at >= C.times(b, by).due) state = 'past';
      else state = 'missing';
      rows.push({ b: bookingOut(b), l: listingOut(l), state, look: LOOK.has(state) || undefined, how: mine.length ? 'linked' : byHand.length ? 'byhand' : undefined, tasks: all.map(out) });
    }
    rows.sort((x, y) => x.b.out.localeCompare(y.b.out) || ledgerOrder.titles(x.l.t, y.l.t));

    // what changed: tasks of reservations that were cancelled, extended or moved, newest checkout first among the days to
    // come, then the days gone, the latest first (as Reservations lists stays)
    const changed = [];
    for (const [id, list] of ofBooking) {
      const b = byId.get(id), l = listings.get(b.listing);
      for (const t of list) {
        const why = !booked(b) ? 'cancelled' : extended(b) ? 'extended' : t.state === 'Cancelled' && !at(t, b) ? 'elsewhere' : dayOf(t.due) && dayOf(t.due) !== b.out ? 'moved' : t.state === 'Cancelled' && leftOut(b) ? 'leftout' : '';
        let kind;
        if (t.state === 'Cancelled') kind = why ? 'cancelled' : 'dropped';
        else if (!t.closed && (why === 'cancelled' || why === 'extended')) kind = 'open';
        else if (!t.closed && t.firstDue && dayOf(t.firstDue) !== dayOf(t.due)) kind = 'moved';
        else continue;
        changed.push({ kind, why, look: kind === 'open' || kind === 'dropped' || undefined, b: bookingOut(b), l: listingOut(l), task: out(t) });
      }
    }
    const ahead = x => x.b.out >= today;
    changed.sort((x, y) => (ahead(y) - ahead(x)) || (ahead(x) ? x.b.out.localeCompare(y.b.out) : y.b.out.localeCompare(x.b.out)) || String(y.task.stateAt || y.task.time).localeCompare(String(x.task.stateAt || x.task.time)));

    // what needs a look, each reservation once: a checkout above, and a changed task below whose checkout is not one of those
    const flagged = new Set(rows.filter(r => r.look).map(r => r.b.h));
    const sums = { checkouts: rows.length, look: flagged.size + new Set(changed.filter(x => x.look && !flagged.has(x.b.h)).map(x => x.b.h)).size };
    for (const r of rows) sums[r.state] = (sums[r.state] || 0) + 1;
    sums.withTask = rows.filter(r => r.tasks.length).length;
    sums.changed = changed.length; sums.cancelledTasks = changed.filter(x => x.task.state === 'Cancelled').length;
    return { ok: true, today, to, days: span, windows: MAY.windows, syncDays: far, listings: book.listings.length, templated: book.listings.filter(l => l.template).length, activated: book.activated, sums, rows, changed: changed.slice(0, 400), more: changed.length > 400 || undefined };
  }
  // the number beside it in the menu: the checkouts of the days the sync covers, and the changed tasks, that need a look
  async function count(site, me) {
    const r = await page(site, me).catch(() => null);
    return r && r.ok && !r.loading && !r.none ? r.sums.look : r && r.none ? 0 : null;
  }
  return { page, count };
};
Object.assign(module.exports, { LOOK, groupHandle });
