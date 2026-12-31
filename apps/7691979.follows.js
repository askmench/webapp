// App 7691979 on mench.com: Task Mapper (@TaskMapper). The work that follows a stay besides the cleaning of its checkout.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references one of these works keeps its tasks in step with the reservations, as the checkout sync keeps the cleanings (7691979.checkout.js), with no AI asked. They stand under @WorkThatFollowsAStay:

     @InspectionTasks      somebody looks at each home once it was cleaned: one task for each checkout that has a cleaning. It starts an hour after the guest left, and not before @HourAnInspectionStarts, and is due when the next guest checks in, or
                           @DaysAnInspectionMayWait days after the checkout where nobody comes before
     @LongStayCleanings    a home is cleaned while its guest stays on: every @NightsBetweenCleaningsOfAStay nights, or as many as the loop says behind the name (@LongStayCleanings 10), and not in the last
                           @NightsWithNoCleaningBeforeCheckout nights. A guest who goes on in another reservation at the same home has one stay, as at a checkout (goesOn)

     @DamageClaims         what a guest broke is claimed from them while their booking site still takes it: one task for each report that says so, due @DaysToClaimDamage days after they left. A report says so by the answer that was chosen in
                           its form (apps/7938657.js): an intent that references @DamageClaims itself (#AGuestBrokeIt). The guest is the one whose stay the report names, or else the last who was in that home when it was written (stayOf). The task answers the report, which has the
                           photos, and there is one for each report, whoever made it. It is never cancelled by itself

   homes      those whose listing names a Cleaning Task Template, and for a claim all of them. Where the loop is kept to a space it runs, those of that space: the listings of the connections shared with it, with one under it or with one above it
   who        what the listing says for itself (Inspection Task Group, Cleaning Task Group: a space, then whoever of it), and where it says nothing that is on Mench, whom the loop gives them to (+@), in the space it is kept to. With
              nobody named a task is the space's, for whoever of it takes it
   what       a copy of the template the listing names (Inspection Task Template, Cleaning Task Template), or else of the intent the loop says behind the name (@InspectionTasks #InspectAHome, @DamageClaims #ClaimTheDamage). Then how to get in, and what the listing says to an
              inspector (Instructions Inspector, Instructions Inspector Checklist) or to a cleaner. How long an inspection takes is its Inspection Budget Minutes
   a task     names the listing, the reservation and the work itself, with the number of the cleaning behind it where a stay has several, and answers its loop. So every run finds it again, and nobody takes it for the cleaning of a checkout
   in step    with the reservation, within a minute of its change: the task moves with it, goes on for another guest who leaves that day, is cancelled where nothing is left to do, and is set going again where it is needed after all. What became
              of it is said under it, and whoever has it is told outside Mench as well (teller)
   by hand    the title, the day and the people somebody gave it stay, and so does what somebody finished or cancelled

   `dry`: what it would do, nothing written: how Task Mapper says what each of them comes to before it is begun (look). */
const mench = require('../interactions'), given = require('../given'), spaces = require('../spaces'), zones = require('../zones'), C = require('./7691979.checkout');
const Sx = require('../say');
const N = Number, NONE = mench.NONE, SOME = mench.SOME;
const GO = require('../numbers')({ starts: 'HourAnInspectionStarts', waits: 'DaysAnInspectionMayWait', every: 'NightsBetweenCleaningsOfAStay', last: 'NightsWithNoCleaningBeforeCheckout', claim: 'DaysToClaimDamage' });
const { MENTION, NEXT, REPLY } = require('../ids');

/* ---------- pure ---------- */
/** The inspections: what plan() says of each checkout, by what the loop of the cleanings says, with the hours somebody has to look at the home in @param {any[]} bookings @param {(id: number) => any} [home] @param {any} [says] */
function inspections(bookings, home = id => id, says = undefined) {
  const comes = new Map(); for (const b of bookings) if (C.booked(b) && b.listing && b.in) { const k = home(b.listing); comes.set(k, [...(comes.get(k) || []), b]); }
  return C.plan(bookings, home, says).map(x => {
    if (!x.need) return x;
    const free = C.plusMinutes(x.start.slice(11), 60), from = zones.oclock(GO.starts), start = x.b.out + ' ' + (free > from ? free : from), last = C.addDays(x.b.out, GO.waits);
    const next = (comes.get(home(x.b.listing)) || []).filter(c => c.id !== x.b.id && c.in >= x.b.out).map(c => c.in).sort()[0], due = (next && next < last ? next : last) + ' ' + C.DUE;
    return { ...x, start, due: due > start ? due : x.b.out + ' ' + C.plusMinutes(start.slice(11), 60), late: '' };
  });
}
/** The cleanings of those who stay on: { of: the reservation of that day, n: which one of the stay, day, end: the day they leave in the end } @param {any[]} bookings @param {(id: number) => any} [home] @param {number} [every] @param {number} [last] */
function during(bookings, home = id => id, every = GO.every, last = GO.last) {
  const on = C.goesOn(bookings, home), by = new Map(bookings.map(b => [b.id, b])), later = new Set([...on].filter(([id]) => C.booked(by.get(id))).map(([, b]) => b.id)), step = Math.max(2, Math.round(every) || GO.every), out = [];
  for (const b of bookings) {
    if (!C.booked(b) || !b.listing || !b.in || !b.out || later.has(b.id)) continue;
    const its = [b]; for (let x = on.get(b.id); x && its.length < 60 && !its.includes(x); x = on.get(x.id)) its.push(x);
    const end = its[its.length - 1].out, until = C.addDays(end, -last);
    for (let n = 1, day = C.addDays(b.in, step); day <= until && n < 400; n++, day = C.addDays(b.in, step * n)) { const of = its.find(x => x.in <= day && day < x.out); if (of) out.push({ of, n, day, end }); }
  }
  return out;
}
/** The same as checkouts, each of a day of its own, so that they are matched with their tasks as those are (match): a cleaning is known by its reservation and its number. `had`: the tasks there are, { bookings, n, day, listing }. One that is wanted no
    more says why: its reservation was cancelled or deleted, its guest moved to another home, or leaves before @param {any[]} bookings @param {(id: number) => any} home @param {any[]} had @param {number} [every] */
function duringAsStays(bookings, home, had, every) {
  const key = (id, n) => id + ':' + n, by = new Map(bookings.map(b => [b.id, b])), out = during(bookings, home, every).map(x => ({ b: { ...x.of, id: key(x.of.id, x.n), out: x.day }, of: x.of, n: x.n, end: x.end, need: true, next: null, why: '', start: x.day + ' ' + C.START, due: x.day + ' ' + C.DUE, late: '' })), known = new Set(out.map(x => x.b.id));
  for (const t of had) for (const id of t.bookings) { const k = key(id, t.n), b = by.get(id); if (!b || known.has(k)) continue; known.add(k);
    out.push({ b: { ...b, id: k, listing: t.listing || b.listing, out: t.day }, of: b, n: t.n, end: b.out, need: false, next: null, why: b.gone ? 'deleted' : !C.booked(b) ? 'cancelled' : !b.listing || (t.listing && home(b.listing) !== home(t.listing)) ? 'elsewhere' : 'shorter', start: t.day + ' ' + C.START, due: t.day + ' ' + C.DUE, late: '' }); }
  return { stays: out, tasks: had.map(t => ({ ...t, bookings: t.bookings.map(id => key(id, t.n)) })) };
}
/** Whose stay something that was broken is of: the last guest who was in that home when it was reported, or null. Somebody who comes that day is in from the hour a cleaning is due @param {any[]} bookings @param {(id: number) => any} home @param {number} listing @param {string} at 'YYYY-MM-DD HH:MM', by the clock there */
const stayOf = (bookings, home, listing, at) => bookings.filter(b => C.booked(b) && b.listing && b.in && b.out && home(b.listing) === home(listing) && b.in + ' ' + C.DUE <= at).sort((a, b) => b.in.localeCompare(a.in) || b.out.localeCompare(a.out))[0] || null;
/** The claims, each as a stay of its own that is known by its report: { b, of, about: the report }. One that somebody made already is not wanted again @param {any[]} bookings @param {(id: number) => any} home @param {any[]} reports { id, what, listing, stay, at, claims } @param {any[]} had the claims this member made, { id, … } */
function claims(bookings, home, reports, had) {
  const mine = new Set(had.map(t => t.id)), stays = reports.map(r => { const of = bookings.find(b => b.id === r.stay && C.booked(b) && b.out) || stayOf(bookings, home, r.listing, r.at); return of && { b: { ...of, id: r.id, listing: r.listing }, of, about: r, need: r.claims.every(id => mine.has(id)), next: null, why: '', start: r.at, due: C.addDays(of.out, GO.claim) + ' ' + C.DUE, late: '' }; }).filter(Boolean);
  return { stays, tasks: had.map(t => ({ ...t, bookings: reports.filter(r => r.claims.includes(t.id)).map(r => r.id) })) };
}
/** whether a listing is one of a space's: a connection that keeps it is shared with that space, with one under it or with one above it @param {any} p the spaces there are @param {number[]} its @param {number} space */
const isOf = (p, its, space) => !space || its.some(s => s === space || spaces.above(p, s).includes(space) || spaces.above(p, space).includes(s));

/* ---------- what each of them is ---------- */
const said = list => list.map(([head, words]) => [head(), words]), ENTRY = () => Sx('SayCheckInInstructions2u1d', "Check-in instructions:");
const WORKS = {
  inspectiontasks: {
    begins: 'InspectAHome', wanted: (data, had, o) => ({ stays: inspections(data.bookings, data.home, o.rule), tasks: had }), group: l => l.lookers, template: l => l.look, minutes: l => N(l.minutes) || 0,
    title: () => Sx('SayINSPECT19ju', "{} INSPECT {} {}", '{estimated_hours}', '{property_nickname}', '{guest_name}'), words: () => [],
    tells: l => said([[ENTRY, l.checkin], [() => Sx('SayInspectorInstructions96cf', "Inspector instructions:"), l.looker], [() => Sx('SayWhatToLookAt8onz', "What to look at:"), l.looks]])
  },
  longstaycleanings: {
    wanted: (data, had, o) => duringAsStays(data.bookings, data.home, had, N(o.value) || undefined), group: l => l.group, template: l => l.template, minutes: () => 0,
    title: () => Sx('SayCLEANDURINGTHESTAY3oyo', "{} CLEAN DURING THE STAY {} {}", '{estimated_hours}', '{property_nickname}', '{guest_name}'), words: x => [Sx('SayTheGuestIsStayingHereUntilAgreeWithThemFirst8rha', "The {guest} is staying here until {}. Agree with them first on the hour that suits them.", C.dayName(x.end))],
    tells: l => said([[ENTRY, l.checkin], [() => Sx('SayCleanerInstructions27sl', "Cleaner instructions:"), l.cleaner]])
  },
  damageclaims: {
    begins: 'ClaimTheDamage', all: true, back: () => GO.claim, wanted: (data, had, o, reports) => claims(data.bookings, data.home, reports, had), group: () => '', template: () => '', minutes: () => 0, tells: () => [],
    title: x => Sx('SayCLAIM95ss', "CLAIM {} {}: {}", '{property_nickname}', '{guest_name}', x.about.what.replace(/[{}]/g, '')),
    words: x => [Sx('SayStayedHereFromTo8zh9', "{} stayed here from {} to {}.", C.plain(x.of.guestName) || Sx('SayGuest', "{Guest}"), C.dayName(x.of.in), C.dayName(x.of.out)) + (x.of.ch ? ' ' + Sx('SayTheyBookedOn2tj5', "They booked on {}.", C.plain(x.of.ch)) : ''), Sx('SayThePhotosAreInTheReport9fry', "The photos are in the report.")]
  }
};

/* checkout   the checkout sync (7691979.checkout.js), whose `parts` these tasks are made and changed with;  reads(me)   whether a member may read an intent, as SQL over its row p;  accounts(ids)   which of these entities are members;  tagOf(tag)   the hashtag an intent has today, by the one it was born with;  says(me)   what this member's loop of the cleanings asks of a stay (apps/3904406.lines.js) */
module.exports = ({ q, pub, portfolio, tasks, idsOf, checkout, reads = () => 'true', accounts = async list => new Set(list), tagOf = async tag => tag, says = async () => undefined, log = () => {}, now = Date.now }) => {
  const { tasksOf, groupOf, templateOf, fromTemplate, sourceOf, rewrite, headsOf, cancel, handedOn, teller, duty, handsOver } = checkout.parts;
  const kindOf = async born => (await C.kindsOf(q)).find(k => k.born === born) || null;

  // What a loop says of its work: what stands behind its name, how it titles a task, whom it gives them to, and the space it is kept to, which its writer has to run
  async function asked(me, loop, kind) {
    const o = { tag: loop ? loop.hashtag : '', value: '', title: '', to: [], space: null, no: '' }; if (!loop) return o;
    const E = await idsOf(q, ['CheckoutTaskTitle']), p = await spaces.now(), rows = await mench.links(q, { with: { u: 'entity_in' }, intent_in: loop.intent, entity_in: SOME, entity_out: NONE, intent_out: NONE }, `l.id, l.entity_type AS type, l.entity_in AS u, l.value, u.handle, (${given.WORKS('l')}) AS work`, 'l.id');
    const of = id => String((rows.find(r => N(r.u) === N(id) && String(r.value || '').trim()) || {}).value || '').trim(), people = rows.filter(r => r.work), some = await accounts(people.map(r => N(r.u))), named = rows.map(r => N(r.u)).filter(id => p.byId.has(id)), runs = spaces.stand(p, N(me.id)).runs;
    Object.assign(o, { value: of(kind.id), title: of(E.checkouttasktitle), to: [...new Set(people.filter(r => some.has(N(r.u))).map(r => r.handle))] });
    const at = named.find(id => runs.has(id)); if (at) o.space = { id: at, handle: p.byId.get(at).handle }; else if (named.length) o.no = Sx('SayIsNotASpaceYouRun5gkf', "@{} is not {a space} you run", p.byId.get(named[0]).handle);
    return o;
  }
  // the intent the loop says behind the name, by its number or its hashtag
  const templateSaid = async (me, value) => { const m = /^#([A-Za-z0-9]{1,55})$/.exec(value); if (!m) return null; const [p] = /^\d+$/.test(m[1]) ? await mench.intents(q, { id: m[1] }, 'hashtag') : []; return templateOf(me, p ? p.hashtag : m[1]); };

  /* What was reported since a day as broken by a guest: the tasks in which an answer was chosen that references the kind, of those this member may read, each with the home it names (`of`: a listing's number → it) and the stay, where it names one of these, when that was by the clock there, and
     the claims there are of it. What is broken is its title without the name of the home, which opens it */
  async function reported(me, kind, of, from, zone, stays = []) {
    const E = await idsOf(q, ['todo']), bare = { entity_out: NONE, intent_out: NONE }, answers = (await mench.links(q, { entity_type: MENTION, entity_in: kind.id, intent_in: SOME, ...bare }, 'DISTINCT l.intent_in')).map(r => N(r.intent_in)); if (!answers.length || !of.size) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: NEXT, intent_out: answers, entity_in: NONE, entity_out: NONE, 'p.body': SOME, if: `${reads(me)} AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = ${N(E.todo) || 0} AND t.entity_out IS NULL AND t.intent_out IS NULL)` }, `DISTINCT p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time`);
    const new$ = rows.filter(r => C.addDays(C.here('UTC', new Date(r.time).getTime(), 1).today, 1) >= from), ids = new$.map(r => r.id), at = new Map(), its = new Map(), made = new Map(), booked = new Set(stays); if (!ids.length) return [];
    for (const l of await mench.links(q, { entity_type: MENTION, intent_in: ids, entity_in: SOME, ...bare }, 'l.intent_in, l.entity_in', 'l.id')) { const e = N(l.entity_in), to = of.has(e) ? at : booked.has(e) ? its : null; if (to && !to.has(N(l.intent_in))) to.set(N(l.intent_in), e); }
    for (const l of await mench.links(q, { entity_type: REPLY, intent_out: ids, intent_in: SOME, if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = ${N(kind.id)} AND k.entity_out IS NULL AND k.intent_out IS NULL)` }, 'l.intent_in, l.intent_out')) made.set(N(l.intent_out), [...(made.get(N(l.intent_out)) || []), N(l.intent_in)]);
    return new$.filter(r => at.has(N(r.id))).map(r => { const id = N(r.id), l = of.get(at.get(id)), name = [l.title, l.nickname].find(x => x && String(r.title).startsWith(x + ': ')); return { id, hashtag: r.hashtag, what: String(r.title).slice(name ? name.length + 2 : 0).trim(), listing: l.id, stay: its.get(id) || 0, at: C.here(zone(l.id), new Date(r.time).getTime(), 1).at, claims: made.get(id) || [] }; });
  }

  /** One work kept in step, for whoever's loop it is. `only`: the reservations that changed just now, and nobody else's. Gives what was done: each list of { hashtag, listing, day } @param {any} site @param {any} me @param {string} born @param {{ loop?: any, dry?: boolean, only?: Set<number> | null }} [how] */
  async function keep(site, me, born, { loop = null, dry = false, only = null } = {}) {
    const W = WORKS[born], kind = await kindOf(born), report = { ok: true, homes: 0, wanted: 0, created: [], moved: [], cancelled: [], reopened: [], adopted: [], regiven: [], stoodin: [], kept: 0, skipped: [], notes: [] }; if (!W || !kind) return report;
    const o = await asked(me, loop, kind); if (o.no) { report.notes.push(o.no); return report; }
    if (born === 'inspectiontasks') { const rule = o.rule = await says(me); if (rule && (rule.odd || []).length) { report.notes.push(Sx('SayThisLineCannotBeRead9mt6', "this line cannot be read: {}", rule.odd.join(', '))); return report; } }      // (an inspection follows the cleaning it looks at)
    const { site: own } = await zones.now(q), ms = now(), span = C.DAYS, { today, end } = C.here(own, ms, span), from = C.addDays(today, -(W.back ? W.back() : 1)), nth = t => ({ ...t, n: N(t.said) || 0 });
    const held = (await tasksOf(me, { from, kind: kind.id })).map(nth); if (only) held.push(...(await tasksOf(me, { bookings: [...only], kind: kind.id })).filter(t => !held.some(h => h.id === t.id)).map(nth));
    const data = await portfolio.checkouts(me, { from, to: C.addDays(end, 1 + GO.waits), wait: 90000, all: W.all, also: [...new Set([...(only || []), ...held.filter(t => t.open || t.ours).flatMap(t => t.bookings)])], now: !!only });
    if (!data) throw Object.assign(new pub.Say(Sx('SayYourReservationsAreStillBeingReadTryAgainInA5ht4', "Your {reservations} are still being read. Try again in a minute")), { again: true });
    // the homes this loop is about, and, of a change, the ones it touched
    const p = await spaces.now(), homes = new Set(data.listings.filter(l => isOf(p, data.spaces(l.id), o.space ? o.space.id : 0)).map(l => data.home(l.id)));
    if (!loop) report.space = nearest(p, N(me.id), data);
    if (only) { const near = new Set([...data.bookings.filter(b => only.has(b.id)).map(b => b.listing), ...held.filter(t => t.bookings.some(id => only.has(id))).map(t => t.listing)].filter(Boolean).map(data.home)); for (const h of homes) if (!near.has(h)) homes.delete(h); }
    const listingOf = new Map(data.listings.filter(l => homes.has(data.home(l.id))).map(l => [l.id, l])), here = id => listingOf.has(id), had = held.filter(t => t.listing && homes.has(data.home(t.listing))); report.homes = homes.size;
    const clocks = new Map(), there = id => clocks.get(id) || clocks.set(id, C.here(data.zone(id) || own, ms, span)).get(id);
    const { stays: all, tasks: mine } = W.wanted(data, had, o, W.back ? await reported(me, kind, listingOf, from, id => data.zone(id) || own, data.bookings.map(b => b.id)) : []), stays = all.map(x => (x.need && !here(x.b.listing) ? { ...x, need: false, why: x.why || 'elsewhere' } : x)).filter(x => x.b.listing || mine.some(t => t.bookings.includes(x.b.id))).sort((a, b) => a.b.out.localeCompare(b.b.out) || String(a.b.id).localeCompare(String(b.b.id)));
    const { of, over } = C.match(stays, mine, data.home), by = new Map(stays.map(x => [x.b.id, x])), ahead = x => { const h = there(x.b.listing); return x.about ? x.due > h.at : x.b.out >= h.today && x.b.out <= h.end; }, tell = teller(site, me, dry, report.notes), slot = (listing, day, x = null) => (x && x.about ? 'the report ' + x.about.id : data.home(listing) + ' ' + day), taken = new Set(); report.wanted = stays.filter(x => x.need && ahead(x)).length;

    // whose they are, and what they are made of: what the listing says, or else the loop
    const groups = new Map(), templates = new Map(), groupSaid = async v => { const k = String(v || '').toLowerCase(); if (!groups.has(k)) groups.set(k, k ? await groupOf(v) : null); return groups.get(k); };
    // (somebody its field names may be off that day: duty, apps/11662710.js)
    const onDuty = duty(me, { from, to: C.addDays(end, 1 + GO.waits), homes: async () => { const list = []; for (const l of data.listings) list.push({ city: l.city || '', g: await groupSaid(W.group(l)) }); return list; } });
    const whoFor = async (l, day, text = '') => { const g = await groupSaid(W.group(l)); if (!g || !p.byId.has(g.id)) return o.space || o.to.length ? { space: o.space ? o.space.handle : '', to: o.to, for: [] } : null; const on = await onDuty(g, l.city || '', day, C.givenIn(text).split(' ').filter(Boolean)); return { space: g.handle, to: on.who.map(x => x.handle), for: on.next ? on.off.map(x => x.handle) : [], on }; };
    const templateFor = async l => { const v = W.template(l), k = String(v || '').toLowerCase(); if (!templates.has(k)) templates.set(k, (v && await templateOf(me, v)) || (await templateSaid(me, o.value))); return templates.get(k); };
    const E = await idsOf(q, ['DueDate', 'StartAfter', 'EstimatedMinutes', 'InPlaceOf', 'todo']), handles = new Map((await mench.entities(q, { id: Object.values(E).map(N).filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])), called = h => handles.get(N(E[h.toLowerCase()])) || h, dueH = called('DueDate'), startH = called('StartAfter'), placeH = called('InPlaceOf'), handOver = handsOver(tell, placeH, report), takes = new RegExp('^\\s*@' + called('EstimatedMinutes') + '[ \\t]+(\\d+)', 'im'), minutesIn = text => N((takes.exec(String(text || '')) || [])[1]) || 0;
    const names = (x, l) => ({ guest: x.b.guestName || Sx('SayGuest', "{Guest}"), nickname: l.nickname || l.title, title: l.title, day: x.b.out, code: x.b.code, stay: (x.of || x.b).handle }), titleOf = (x, l, minutes) => C.plain(C.fillTitle(o.title || W.title(x), { ...names(x, l), hours: C.hoursOf(minutes) }));
    const one = async t => { const c = await tasks.one(site, me, t.hashtag).catch(() => null); return c && c.hashtag && !c.locked ? c : null; }, hour = v => String(v).slice(11), line = (x, t, l) => ({ hashtag: t.hashtag, listing: l.title, day: x.start.slice(0, 10) });

    // the ones nobody needs any more
    for (const [t, [x]] of of) if (t.state !== 'Cancelled') taken.add(slot(t.listing, t.day, x));
    for (const t of over.filter(t => t.day >= there(t.listing).today)) {
      const x = by.get(t.bookings[0]), task = await one(t); if (!x || !task) continue; if (!dry) await cancel(site, me, t);
      const why = x.why === 'cancelled' || x.why === 'deleted' ? Sx('SayTheReservationWasCancelledSoThisTaskIsCancel6gti', "The {reservation} was cancelled, so this {task} is cancelled too.") : x.why === 'shorter' ? Sx('SayTheGuestLeavesEarlierSoThisTaskIsCancelled2943', "The {guest} leaves earlier, so this {task} is cancelled.") : x.why === 'extended' ? Sx('SayTheGuestStaysOnSoThisTaskIsCancelledThereIsA9jjr', "The {guest} stays on, so this {task} is cancelled. There is another for the day they leave.") : Sx('SayTheGuestMovedToAnotherListingSoThisTaskIsCan16el', "The {guest} moved to another {listing}, so this {task} is cancelled.");
      await tell(task, why, Sx('SayATaskOfYoursIsCancelled', "{A task} of yours is cancelled"), false); report.cancelled.push({ hashtag: t.hashtag, listing: data.title(t.listing), day: t.day });
    }
    // the ones there are, each once
    for (const [t, xs] of of) {
      const x = xs.reduce((a, b) => (b.start > a.start ? b : a)), l = listingOf.get(x.b.listing), again = t.state === 'Cancelled' && t.ours && !!l && x.due > there(x.b.listing).at && !taken.has(slot(x.b.listing, x.b.out, x)), at = l && line(x, t, l), from = xs[0].after, free = () => { if (from) for (const y of xs) y.task = null; };
      if (!l || (!t.open && !again)) { free(); continue; } const task = await one(t); if (!task) { free(); continue; }
      if (again) { if (!dry) await tasks.settle({ ...me, site: site.id }, { task: t.hashtag, state: 'Pending' }); taken.add(slot(x.b.listing, x.b.out, x)); }
      const src = await sourceOf(site, me, t.hashtag), g = await whoFor(l, x.start.slice(0, 10), src || ''), was = { start: String(task.start || ''), due: String(task.due || '') }, over$ = x.due <= there(x.b.listing).at, due = over$ || (was.due && was.due !== x.due && !from && !again && stillFits(was, x) && await checkout.byHand(t.hashtag, 'due')) ? was : x;      // (over$: its time has passed, so nothing moves it any more)
      let next = src, handed = false; if (src !== null && from) next = handedOn(src, from.map(id => by.get(id)).filter(Boolean).map(y => y.of || y.b), x.of || x.b);
      const title = titleOf(x, l, minutesIn(task.text)); if (String(task.title || '').trim() !== title && !(await checkout.byHand(t.hashtag))) { if (!dry) await tasks.edit(site, me, { task: t.hashtag, title }).catch(e => report.notes.push(Sx('SayItsTitleWasNotChanged5mwn', "#{}: its title was not changed ({})", t.hashtag, String(e.message || e).slice(0, 80)))); if (next !== null) next = [title, ...next.split('\n').slice(1)].join('\n'); }
      if (next !== null && g && g.space && (again || t.state === 'Pending') && due.due > there(x.b.listing).at) { const anew = C.inPlace(C.regiven(next, g.space, [...groups.values()].filter(Boolean).map(y => y.handle).concat(o.space ? [o.space.handle] : []), g.to, await headsOf(t.hashtag, next)), placeH, g.for); if (anew !== next && !(await checkout.byHand(t.hashtag, 'whom'))) { next = anew; handed = true; report.regiven.push(at); } }
      if (next !== null && next !== src && !dry) await rewrite(site, me, t.hashtag, next); if (handed && g.on) await handOver(task, l, due.start.slice(0, 10), src, g.on, due.start, due.due);
      const same = was.start === due.start && was.due === due.due, now$ = { ...task, start: due.start, due: due.due }, day = C.dayName(due.start.slice(0, 10)), last = due.due.slice(0, 10) === due.start.slice(0, 10) ? hour(due.due) : C.dayName(due.due.slice(0, 10)) + ', ' + hour(due.due); if (!same && !dry) await tasks.edit(site, me, { task: t.hashtag, start: due.start, due: due.due });
      if (again) { await tell(now$, Sx('SayTheGuestIsBookedAgainThisTaskIsNeededAfterAl2w67', "The {guest} is booked again: this {task} is needed after all, from {} on {} until {}.", hour(due.start), day, last), Sx('SayATaskOfYoursIsNeededAfterAllOn3jrj', "{A task} of yours is needed after all, on {}", day)); report.reopened.push(at); }
      else if (from && !xs[0].on) { await tell(now$, Sx('SayThisTaskIsForAnotherGuestNowAtItCanBeginAtOn76p3', "This {task} is for another {guest} now: {}, at {}. It can begin at {} on {}, and is due by {}.", x.b.guestName || Sx('SayGuest', "{Guest}"), l.title, hour(due.start), day, last)); report.adopted.push(at); }
      else if (!same) { const other = was.start.slice(0, 10) !== due.start.slice(0, 10); await tell(now$, Sx('SayTheReservationChangedAndThisTaskWithItItCanB5zyu', "The {reservation} changed, and this {task} with it: it can begin at {} on {}, and is due by {}.", hour(due.start), day, last), other ? Sx('SayATaskOfYoursMovedTo4029', "{A task} of yours moved to {}", day) : ''); report.moved.push(at); }
      else report.kept++;
    }
    // and the ones there are not yet
    for (const x of stays.filter(x => x.need && !x.task && ahead(x))) {
      const l = listingOf.get(x.b.listing), key = slot(x.b.listing, x.b.out, x), b = x.of || x.b, at = { listing: l.title, day: x.b.out }; if (x.due <= there(x.b.listing).at || taken.has(key)) continue;
      const g = await whoFor(l, x.start.slice(0, 10)), t = await templateFor(l), min = W.minutes(l) || minutesIn((t || {}).text), { words, refs } = t ? fromTemplate(t, dueH, startH) : { words: [], refs: [] }, has = h => refs.some(r => new RegExp('^\\s*@' + h + '(?![A-Za-z0-9_])', 'i').test(r)), fill = v => C.plain(C.fillNames(v, names(x, l)));
      const text = [titleOf(x, l, min), ...W.words(x), ...words, ...W.tells(l).flatMap(([head, v]) => { const its = fill(v); return its ? ['', head, its] : []; }), '', ...refs, ...(min && !has(called('EstimatedMinutes')) ? ['@' + called('EstimatedMinutes') + ' ' + min] : []), ...(has(called('todo')) ? [] : ['@' + called('todo')]), '@' + startH + ' ' + x.start, '@' + dueH + ' ' + x.due,
        ...(g && g.space ? ['@' + g.space] : []), ...(g ? g.to : []).map(h => given.now.mark + h), ...(g && g.for.length ? ['@' + placeH + ' ' + g.for.map(h => '@' + h).join(' ')] : []), '@' + l.handle, '@' + b.handle, '@' + kind.handle + (x.n ? ' ' + x.n : ''), ...[x.about && x.about.hashtag, o.tag].filter(Boolean).map(t => '+#' + t)].join('\n').replace(/\n{3,}/g, '\n\n');
      try { const made = dry ? { hashtag: '' } : await tasks.create(site, me, { text, private: true, importing: true }); taken.add(key); report.created.push({ hashtag: made.hashtag, ...at }); if (g && g.for.length) report.stoodin.push({ hashtag: made.hashtag, ...at, to: g.to, for: g.for }); } catch (e) { report.skipped.push({ ...at, why: String(e.message || e).slice(0, 120) }); }
    }
    report.notes = [...new Set([...report.notes, ...report.skipped.map(s => s.why)])];
    if (!dry) log('[follows] member ' + me.id + ', ' + kind.handle + (only ? ' of ' + only.size + ' changed reservations' : ' from ' + today + ' to ' + end) + ': ' + ['created', 'moved', 'cancelled', 'reopened', 'adopted', 'regiven'].map(k => report[k].length + ' ' + k).join(', ') + ', ' + report.kept + ' as they were' + (report.skipped.length ? ', ' + report.skipped.length + ' skipped' : ''));
    return report;
  }
  // the space a loop of these could be kept to: of those a member runs, the one that the most of these homes are of, and of several the nearest to them
  const nearest = (p, id, data) => { const its = [...spaces.stand(p, id).runs].map(s => ({ s, n: data.listings.filter(l => data.spaces(l.id).some(x => x === s || spaces.above(p, x).includes(s))).length })).filter(x => x.n).sort((a, b) => b.n - a.n || spaces.level(p, b.s) - spaces.level(p, a.s)); return its.length ? p.byId.get(its[0].s).handle : ''; };
  // a day somebody set stays while the home still has to be looked at, or the guest is still there, on it, and a claim's always
  const stillFits = (was, x) => (x.about ? true : x.n ? was.start.slice(0, 10) < x.end && was.start.slice(0, 10) >= x.of.in : was.start.slice(0, 10) >= x.b.out && was.due > x.start);

  /** What a run did, in a few words: nothing where it changed nothing @param {any} r @param {string} name */
  const did = (r, name) => { const n = k => r[k].length, all = [n('created') && Sx('SayCreated9uo8', "{} created", n('created')), n('moved') && Sx('SayMoved2qle', "{} moved", n('moved')), n('reopened') && Sx('SayNeededAfterAll5hrt', "{} needed after all", n('reopened')), n('adopted') && Sx('SayTakenOver8z4s', "{} taken over", n('adopted')), n('regiven') && Sx('SayReassigned41p5', "{} reassigned", n('regiven')), n('cancelled') && Sx('SayCancelled41jl', "{} cancelled", n('cancelled'))].filter(Boolean); return all.length ? name + ': ' + all.join(', ') : ''; };
  /** What a loop that references one of them does (apps/3904406.run.js), at its times, or for what changed (`only`) @param {any} site @param {any} me @param {any} loop @param {string} born @param {Set<number> | null} [only] */
  async function loopRun(site, me, loop, born, only = null) { const r = await keep(site, me, born, { loop, only }), says = did(r, ((await kindOf(born)) || { name: '' }).name); return { found: says ? [says] : [], trouble: r.notes.slice(0, 3) }; }

  /** For Task Mapper: each of these works, the loop that does it among those this member reads (their own before another's), how many of its tasks there are in the days ahead, and how many it would make now: [{ key, h, name, cover, about, loop, yours, stands, makes, homes, why }], and what a loop of it begins with: the space, the checklist, and every how many nights: { space, template, every } @param {any} site @param {any} me */
  async function look(site, me) {
    const E = await idsOf(q, ['Loops']), out = [];
    for (const k of (await C.kindsOf(q)).filter(k => WORKS[k.born])) {
      const loops = await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.id, entity_out: NONE, intent_out: NONE, 'p.body': SOME, if: `${reads(me)} AND EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.entity_in = ${N(E.loops) || 0} AND r.entity_out IS NULL AND r.intent_out IS NULL AND r.value <> '')` }, 'p.id AS intent, p.hashtag, p.entity_creator AS creator', 'p.id'), its = loops.find(l => N(l.creator) === N(me.id)) || loops[0] || null, yours = !!its && N(its.creator) === N(me.id);
      const r = !its || yours ? await keep(site, me, k.born, { loop: its, dry: true }).catch(() => null) : null;
      out.push({ key: k.born, h: k.handle, space: r ? r.space : undefined, ...(WORKS[k.born].begins ? { template: await tagOf(WORKS[k.born].begins) } : { every: GO.every }), name: k.name, cover: k.cover, about: k.about, loop: its ? its.hashtag : undefined, yours: yours || undefined, homes: r ? r.homes : undefined, makes: r ? r.created.length : undefined, stands: r ? r.kept + r.moved.length : undefined, why: r && r.notes[0] });
    }
    return out;
  }
  return { keep, loopRun, look, did };
};
Object.assign(module.exports, { inspections, during, duringAsStays, stayOf, claims, isOf, WORKS: Object.keys(WORKS) });
