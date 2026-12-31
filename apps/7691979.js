// App 7691979 on mench.com: Task Mapper (@TaskMapper).
/* Task Mapper: the cleaning tasks of the days ahead on one calendar. A line for each home Genie is on for: the intents and the
   entities its custom fields name, then a column for each day, and where a guest leaves, the task that was made for it, by the day it
   was made; one that was cancelled stays where it was, and one that moved says where to. So whoever runs the homes sees at once how
   many cleanings each has, and that none is missing.

   What it reads, for the member who opens it, and nothing it writes:
     the checkouts   every reservation of a listing Genie is on for (apps/3900176.js checkoutBook) that is booked and checks out in
                     the days asked for, of which today is the first, by the clock where the home stands (zones.js): 14 by default
     its task        a task (@todo) that references the reservation, as every task the checkout sync makes does (7691979.checkout.js);
                     where there is none, a task due that day that references the listing, or that is in the listing's
                     Cleaning Task Group and names the listing in its title or words, as one made by hand or imported does (the same
                     task the sync leaves as it is). Only tasks the member may read are named; one they may not is said to be
                     there, and nothing more of it
     how it stands   one of the states below, worked out from the reservation, the listing's cleaning fields and the task
     the calendar    the same by homes and days (`lines`, below), with the tasks that no checkout needs any more: cancelled ones, and
                     open ones whose reservation was cancelled, or whose guest stays on

   A checkout's state (said in words by the page):
     linked      a task references its reservation and is open, due that day
     byhand      a task made by hand or imported is there for that room that day
     done        its task is Finished
     extended    the guest stays on: there is no checkout to clean, and no open task
     leftout     no task: the member's loop wants none after a stay like it (apps/3904406.lines.js)
     later       no task yet: it is further ahead than the loop makes them
     notemplate  no task: the listing has no Cleaning Task Template
     past        no task, and its cleaning time is already over today
     hidden      a task is there that the member may not open
     missing     no task, though the sync should have made one
     twice       more than one open task
     otherday    its open task is due on another day
     elsewhere   its open task is for another home than the one its guest is at
     dropped     its only task was cancelled, though the checkout still needs a cleaning
     extendedopen the guest stays on, but a task is still open
   What else follows a stay (@WorkThatFollowsAStay, 7691979.follows.js), such as an inspection, stands in the calendar too, on the day it begins, or the one it is due once that has passed, with the picture of its kind: it is no cleaning, and is counted among none.
   Which of them need a look is Mench's to say: those that stand under the choice Needs a look (looks). In the calendar a task may stand in three ways more: cancelled, open (though its reservation was cancelled, or its guest stays on), and
   moved, on a day it was due before. */
'use strict';
const mench = require('../interactions');
const listOrder = require('../listorder');
const zones = require('../zones');
const C = require('./7691979.checkout');
const born = require('../born'), { made } = require('../memory'), { INCLUDE, MENTION, REPLY } = require('../ids'), { CheckoutStates: STATES, CheckoutsShow: SHOWS } = require('./7691979.menus');
const N = x => Number(x) || 0;
const low = s => String(s || '').toLowerCase();
const MAY = require('../numbers')({ windows: 'DaysOfCheckoutsToChooseFrom' });
const BARE = new Set(['missing', 'later', 'notemplate', 'dropped']);
// the space a listing's Cleaning Task Group names, the first of its names, as 7691979.checkout.js reads it
const groupHandle = v => C.namesIn(v)[0] || '';
const dayOf = v => String(v || '').slice(0, 10);

module.exports = ({ q, portfolio, tasks, says = async () => ({}), now = Date.now }) => {
  // the states that need a look: what stands under that choice of the filter
  const looks = () => made('the checkouts that need a look', async () => {
    const states = Object.entries(STATES).filter(([k]) => k !== '_'), at = await born.idsOf(q, [SHOWS.look, ...states.map(x => x[1])]), id = N(at[low(SHOWS.look)]), under = new Set((id ? await mench.links(q, { entity_in: id, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id') : []).map(r => N(r.id)));
    return new Set(states.filter(([, h]) => under.has(N(at[low(h)]))).map(([k]) => k));
  });
  // why each of these was cancelled, as the newest comment on it that names a reason says: Map(task → the reason, C.WHY)
  async function whysOf(ids) {
    const said = ids.length ? await mench.links(q, { entity_type: REPLY, intent_in: mench.SOME, intent_out: ids, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out') : [], of = new Map(said.map(l => [N(l.intent_in), N(l.intent_out)])), out = new Map(), whys = C.WHY.keys().map(k => C.WHY.id(k)).filter(Boolean);
    if (of.size && whys.length) for (const l of await mench.links(q, { entity_type: MENTION, intent_in: [...of.keys()], entity_in: whys }, 'l.intent_in, l.entity_in', 'l.id')) out.set(of.get(N(l.intent_in)), C.WHY.of('@' + l.entity_in));
    return out;
  }
  /** GET /api/taskmapper?days=: the checkouts of so many days from today on. `day`: those of one day alone, past or to come (Today, apps/7970729.js) @param {any} site @param {any} me @param {{ days?: any, day?: string }} [query] @returns {Promise<any>} */
  async function page(site, me, { days, day = '' } = {}) {
    const book = await portfolio.checkoutBook(me);
    if (!book) return { ok: true, loading: true };
    if (book.none) return { ok: true, none: true };
    const rule = await says(me), by = rule.by || {}, far = by.days || C.DAYS;      // what their loop asks of a stay before it needs a cleaning, and its own numbers
    // the days the page says it shows are the site's; each home goes by the clock where it stands
    const span = day ? 1 : MAY.windows.includes(N(days)) ? N(days) : far, { site: own } = await zones.now(q), ms = now(), here = C.here(own, ms, span - 1), today = day || here.today, to = day || here.end;
    const listings = new Map(book.listings.map(l => [l.id, Object.assign(l, C.here(l.zone || own, ms, span - 1))]));
    // the task group of each, and what its custom fields name (apps/3900176.js namedIn), as Mench writes it today; a name nothing has there is said as the field has it, and marked (lost)
    const said = sign => [...new Set(book.listings.flatMap(l => (l.names || []).filter(x => x[0] === sign).map(x => low(x.slice(1)))))], groups = book.listings.map(l => low(groupHandle(l.group))).filter(Boolean), handles = [...new Set([...said('@'), ...groups])], tags = said('#');
    const held = new Map([...(handles.length ? await mench.entities(q, { named: handles }, 'id, handle') : []).map(u => [low('@' + u.handle), { id: N(u.id), name: '@' + u.handle }]), ...(tags.length ? await mench.intents(q, { named: tags }, 'id, hashtag') : []).map(p => [low('#' + p.hashtag), { id: N(p.id), name: '#' + p.hashtag }])]);
    for (const l of book.listings) l.gid = (held.get('@' + low(groupHandle(l.group))) || { id: 0 }).id;
    // booked, and extended: the same guest goes on at that home with another reservation; and left out by what their loop asks of a stay. Both as the sync sees it (7691979.checkout.js, plan)
    const booked = b => b.taken !== false;
    const homeOf = id => (listings.get(id) || {}).home || id, why$ = new Map(C.plan(book.bookings.map(b => ({ ...b, guest: b.gid, guestName: b.guest })), homeOf, rule).map(x => [x.b.id, x.why])), extended = b => why$.get(b.id) === 'extended', leftOut = b => why$.get(b.id) === 'leftout', at = (t, b) => { const rooms = t.refs.filter(id => listings.has(id)).map(homeOf); return !rooms.length || rooms.includes(homeOf(b.listing)); };      // at: whether a task is for the home a reservation is at
    const byId = new Map(book.bookings.map(b => [b.id, b]));
    // the tasks: every one that references one of these reservations, and those due in the days shown that reference a listing or a task group
    const got = await tasks.mapped(me, { refs: book.bookings.map(b => b.id), near: [...new Set([...listings.keys(), ...book.listings.map(l => l.gid).filter(Boolean)])], from: C.addDays(today, -1), to: C.addDays(to, 1) });
    const kinds = new Map((await C.kindsOf(q)).map(k => [k.id, k])), kindOf = refs => refs.map(id => kinds.get(id)).find(Boolean), works = got.tasks.filter(t => kindOf(t.refs));
    const ofBooking = new Map(), hiddenOf = new Set(); got.tasks = got.tasks.filter(t => !kindOf(t.refs));
    for (const t of got.tasks) if (t.start) for (const id of t.refs) if (byId.has(id)) ofBooking.set(id, [...(ofBooking.get(id) || []), t]);      // (one that says no start is about something else, such as a payment in dispute)
    for (const h of got.hidden) if (!kindOf(h.refs)) for (const id of h.refs) if (byId.has(id)) hiddenOf.add(id);
    const linked = new Set([...ofBooking.values()].flat().map(t => t.id)), [LOOK, whys] = await Promise.all([looks(), whysOf(got.tasks.filter(t => t.state === 'Cancelled').map(t => t.id))]);
    const out = t => ({ hashtag: t.hashtag, title: t.title, time: t.time, author: t.author, due: t.due, start: t.start, state: t.state, stateAt: t.stateAt, stateBy: t.stateBy, people: t.people });
    const bookingOut = b => ({ h: b.h, code: b.code, guest: b.guest, ch: b.ch, in: b.in, out: b.out, status: b.status });
    const listingOut = l => ({ t: l.title, parent: l.parent, template: l.template, group: l.group });

    // the checkouts, soonest first
    const its = [];
    for (const b of book.bookings) {
      const l = listings.get(b.listing); if (!booked(b) || !b.out || b.out < (day || l.today) || b.out > (day || l.end)) continue;
      const here = t => at(t, b), all$ = (ofBooking.get(b.id) || []).slice().sort((x, y) => y.id - x.id);
      const mine = all$.some(here) ? all$.filter(here) : all$.filter(t => !t.closed);      // (one that references two reservations is the cleaning of the one at its own home, and one of a home its guest has left counts while it is open)
      // a task made by hand or imported for that room that day, where none references the reservation
      const byHand = mine.length ? [] : got.tasks.filter(t => !linked.has(t.id) && !t.refs.some(id => byId.has(id)) && dayOf(t.due) === b.out && !t.closed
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
      its.push({ b, l, all, state, look: LOOK.has(state) || undefined, how: mine.length ? 'linked' : byHand.length ? 'byhand' : undefined });
    }
    its.sort((x, y) => x.b.out.localeCompare(y.b.out) || listOrder.titles(x.l.title, y.l.title));
    const rows = its.map(r => ({ b: bookingOut(r.b), l: listingOut(r.l), state: r.state, look: r.look, how: r.how, tasks: r.all.map(out) }));

    /* The calendar: a line for each home, whether anybody leaves it in these days or not. One that is listed more than once has one, and a multi-unit has one where something stands on it itself, as has a listing where reservations only wait for a home. A task stands once: in the
       home it is for, on the day it is due (or was, where it was cancelled), and on every day it was due before it leaves a mark that says where it went (to). A checkout with no task on its day in its home says so there, with the task it
       has elsewhere, if there is one. `is`: how it stands; `why`: what happened to the reservation of one nobody needs */
    const lines = new Map(), stood = new Map(), standing = new Map(its.map(r => [r.b.id, r.state]));
    for (const l of book.listings) { const x = lines.get(homeOf(l.id)); if (x) x.of.push(l); else lines.set(homeOf(l.id), { of: [l], days: {} }); }
    const put = (home, day, cell) => { const x = lines.get(home); if (x && day >= today && day <= to) (x.days[day] = x.days[day] || []).push(cell); };
    const stand = (t, b, says) => {
      if (stood.has(t.id)) return;
      const rooms = t.refs.filter(id => listings.has(id) && !listings.get(id).multi).map(homeOf), guests = homeOf(b.listing), home = !rooms.length || rooms.includes(guests) ? guests : rooms[0], due = dayOf(t.due) || b.out, cell = { task: out(t), b: bookingOut(b) };
      stood.set(t.id, home + ' ' + due); put(home, due, { ...cell, ...says });
      for (const d of t.dues || []) if (d !== due) put(home, d, { ...cell, is: 'moved', to: due });
    };
    for (const r of its) for (const t of r.all) if (t.state !== 'Cancelled') stand(t, r.b, { is: r.state, look: r.look });
    for (const [id, list] of [...ofBooking].sort((x, y) => Number(booked(byId.get(y[0]))) - Number(booked(byId.get(x[0]))))) for (const t of list) {      // (a cleaning of two reservations is that of the one that stands)
      const b = byId.get(id), same = !dayOf(t.due) || dayOf(t.due) === b.out, why = !booked(b) ? 'cancelled' : extended(b) ? 'extended' : !at(t, b) ? 'elsewhere' : !same ? 'moved' : t.state === 'Cancelled' && leftOut(b) ? 'leftout' : '', over = b.out < (listings.get(b.listing) || { today }).today;      // over: that guest has left, and the cleaning was put off
      stand(t, b, t.state === 'Cancelled' ? { is: 'cancelled', why: why && whys.get(t.id) || why, look: (!why && standing.get(id) === 'dropped') || undefined } : t.closed ? { is: 'done' } : why === 'cancelled' || why === 'extended' ? { is: 'open', why, look: LOOK.has('extendedopen') || undefined } : same ? { is: 'linked' } : { is: 'otherday', look: (!over && LOOK.has('otherday')) || undefined });
    }
    for (const r of its) {
      const home = homeOf(r.b.listing), t = r.all.find(x => !x.closed); if (r.state === 'extended' || r.all.some(x => stood.get(x.id) === home + ' ' + r.b.out)) continue;
      const mark = t && (lines.get(home).days[r.b.out] || []).find(c => c.to && c.task.hashtag === t.hashtag); if (mark) Object.assign(mark, { is: r.state, look: r.look });
      else put(home, r.b.out, { is: r.state, look: r.look, b: bookingOut(r.b), ...(t ? { task: out(t), to: dayOf(t.due) } : {}) });
    }
    for (const t of works) { const b = t.refs.map(id => byId.get(id)).find(Boolean), home = t.refs.filter(id => listings.has(id)).map(homeOf)[0] || (b && homeOf(b.listing)); if (b && home && t.start && t.state !== 'Cancelled') put(home, t.closed || dayOf(t.start) >= today ? dayOf(t.start) : dayOf(t.due), { task: out(t), b: bookingOut(b), is: t.closed ? 'done' : 'linked', kind: kindOf(t.refs).handle }); }
    const calendar = [...lines.values()].filter(x => Object.keys(x.days).length || x.of.some(l => !l.multi && !l.waits)).map(({ of, days }) => { of.sort((a, b) => listOrder.titles(a.title, b.title)); const [l, ...also] = of, names = [...new Map(of.flatMap(y => y.names || []).map(x => [low(x), x])).entries()].map(([k, x]) => (held.has(k) ? { name: held.get(k).name } : { name: x, lost: true }));
      return { h: l.handle, t: l.title, also: also.map(y => y.title), parent: l.parent, names, bare: !of.some(y => y.template) || undefined, off: of.every(y => y.off) || undefined, days }; }).sort((a, b) => listOrder.titles(a.t, b.t));

    // what needs a look, each reservation once, and how many tasks there are in these days, and how many of them were cancelled
    const cells = calendar.flatMap(l => Object.values(l.days).flat()), once = cells.filter(c => c.task && !c.to && !c.kind);
    const sums = { checkouts: rows.length, look: new Set(cells.filter(c => c.look).map(c => c.b.h)).size, tasks: once.filter(c => c.is !== 'cancelled').length, cancelled: once.filter(c => c.is === 'cancelled').length, withTask: rows.filter(r => r.tasks.length).length, whys: {} };
    for (const c of once) if (c.is === 'cancelled' && c.why) sums.whys[c.why] = (sums.whys[c.why] || 0) + 1;
    for (const r of rows) sums[r.state] = (sums[r.state] || 0) + 1;
    return { ok: true, today, to, days: span, windows: MAY.windows, syncDays: far, listings: book.listings.length, templated: book.listings.filter(l => l.template).length, activated: book.activated, sums, rows, lines: calendar, kinds: [...kinds.values()].map(k => ({ h: k.handle, name: k.name, cover: k.cover })) };
  }
  // the number beside it in the menu: the checkouts of the days the sync covers whose task needs a look
  async function count(site, me) {
    const r = await page(site, me).catch(() => null);
    return r && r.ok && !r.loading && !r.none ? r.sums.look : r && r.none ? 0 : null;
  }
  // how many of those checkouts nobody has a cleaning for, whether the sync makes one there or not: what there is to do for whoever plans the cleanings of homes that are new here (apps/7694826.finds.js)
  async function bare(site, me) { const r = await page(site, me, { days: C.DAYS }).catch(() => null); return r && r.ok && !r.loading && !r.none ? r.rows.filter(x => BARE.has(x.state)).length : r && r.none ? 0 : null; }
  return { page, count, bare };
};
Object.assign(module.exports, { groupHandle });
