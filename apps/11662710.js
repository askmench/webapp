// App 11662710 on mench.com: Workload (@Workload), a tab of Tasks: who has how much to do, and who is off. What Mench is, in full: https://mench.com/about
'use strict';
/* One line for each person, so that whoever runs a space sees who has too much and who has room.

     who       the people of the spaces the member runs, and the member. Whoever runs none sees their own line
     what      the tasks the member may read, as Tasks lists them: the open ones, those that are late (#CallATaskLateOnceItsDayIsOver), and for each of seven days how many are due and how many minutes they should take (@EstimatedMinutes)
     at work   whose clock runs at this moment, and on which task (apps/3898243.js): said of a task its reader may read, as its window says it
     unopened  how many of the open tasks somebody has they did not open yet, where the reader may know who opened a task (apps/3897375.opened.js): nothing of the reader's own
     days off  an intent about somebody, one for each stretch of days or for each day of the week. It references @DaysOff and the person, and says @FirstDayOff and @LastDayOff, or @RepeatsOnDaysOfTheWeek with the number of the
               day (0 is Sunday). The person and the people of their spaces read it, and nobody else: when somebody is away is no news for strangers. It counts where the person wrote it, or whoever runs a space they are in

   Who does what is due on a day off (onDuty, duty), asked by what gives a cleaning to somebody (apps/7691979.checkout.js, apps/7691979.follows.js): of those a home names, whoever is there. Where all of them are off, the next person: one of
   the same space who does not run it, else one who is named for another home in that city. It is the one with the least to do that day, and whoever has it by this rule already keeps it, so it does not go from one to another with every
   run. With nobody there it is given to nobody, and whoever wants it takes it (apps/3897375.free.js). Once the day off is taken back, it goes to whom the home names again. When somebody's days off change, the loops that give cleanings are
   run at once (@WhenDaysOffChange, apps/3904406.starts.js) */
const mench = require('../interactions'), spaces = require('../spaces'), zones = require('../zones'), warns = require('./7949897');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { made } = require('../memory'), { MENTION } = require('../ids'), time = require('./3898243'), Openings = require('./3897375.opened');
const N = Number, DAY = /^\d{4}-\d{2}-\d{2}$/, WEEK = 7, low = h => String(h || '').replace(/^[@#]/, '').toLowerCase(), FIELDS = { off: 'DaysOff', from: 'FirstDayOff', to: 'LastDayOff', each: 'RepeatsOnDaysOfTheWeek', takes: 'EstimatedMinutes', place: 'InPlaceOf' };
const MAY = require('../numbers')({ hours: 'HoursOfWorkADay', days: 'DaysOffAtOnce', each: 'TimesOffOfAPerson' });
const plus = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), weekday = day => new Date(day + 'T12:00:00Z').getUTCDay(), apart = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const validDay = day => DAY.test(day) && Number.isFinite(Date.parse(day + 'T12:00:00Z')) && plus(day, 0) === day;
const said = (day, how = { weekday: 'short', month: 'short', day: 'numeric' }) => new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { ...how, timeZone: 'UTC' });

/* ---------- pure ---------- */
/** whether a time off holds on a day @param {{ from?: string, to?: string, week?: number }} x @param {string} day */
const holds = (x, day) => (x.week !== undefined ? weekday(day) === x.week : !!x.from && x.from <= day && day <= (x.to || x.from));
/* Who does what is due on a day: { who, off: those of them who are not there, next: whether somebody else does it in their place }. `named`: whom the home names; `off(id)`: whether somebody is off that day; `has`: who has it now, by handle; `beside`: who
   could do it in their place, in lists, the nearest first; `load(id)`: what each has that day already, [how many, how many minutes] */
function onDuty({ named, off, has = [], beside = [], load = () => [0, 0] }) {
  const there = named.filter(p => !off(p.id)), away = named.filter(p => off(p.id)); if (there.length || !named.length) return { who: there, off: away, next: false };
  const free = beside.map(list => list.filter(p => !off(p.id) && !named.some(x => x.id === p.id))), now = has.map(low), kept = free.flat().find(p => now.includes(low(p.handle))); if (kept) return { who: [kept], off: away, next: true };
  const near = free.find(list => list.length), less = (a, b) => { const x = load(a.id), y = load(b.id); return x[0] - y[0] || x[1] - y[1]; }; return { who: near ? [near.reduce((a, b) => (less(b, a) < 0 ? b : a))] : [], off: away, next: true };
}

/* tasks.list, tasks.mapped;  publish(site, me, text)  an intent written;  remove(site, me, id, tag)  one taken back (apps/31912.js);  accounts(ids)  which of these have an account, as a Set;  idsOf  the ids of entities by the handles they were born with */
module.exports = ({ q, pub, tasks, publish, remove, accounts, idsOf, now = Date.now, log = () => {}, unopened = null, running = null }) => {
  unopened = unopened || ((me, its) => Openings({ q, idsOf }).unseen(me, its));      // { task → the handles of those who have it and did not open it }
  running = running || (async ids => time.of(q, N((await idsOf(q, ['TimeTracked'])).timetracked) || 0, { who: ids, running: true }));      // the stretches of these people that have no end yet
  const { Say, Refuse } = pub, at = async () => { const k = await idsOf(q, Object.values(FIELDS)); return Object.fromEntries(Object.entries(FIELDS).map(([key, h]) => [key, N(k[low(h)]) || 0])); };
  const runs = (p, me, who) => { const { runs: all } = spaces.stand(p, N(me)); return [...p.byId.values()].some(t => t.people.has(N(who)) && all.has(t.id)); };
  const named = ids => mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`);
  // every time off there is: [{ id, tag, who, by, from, to } or { …, week }]
  const all = () => made('the days off', async () => {
    const k = await at(); if (!k.off) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: k.off, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME }, 'DISTINCT p.id, p.hashtag, p.entity_creator AS creator', 'p.id'); if (!rows.length) return [];
    const refs = await mench.links(q, { entity_type: MENTION, intent_in: rows.map(r => N(r.id)), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.value', 'l.id'), people = await accounts([...new Set(refs.map(r => N(r.entity_in)))]);
    const byIntent = new Map();
    for (const x of refs) { const id = N(x.intent_in); if (!byIntent.has(id)) byIntent.set(id, []); byIntent.get(id).push(x); }
    return rows.map(r => { const own = byIntent.get(N(r.id)) || [], of = id => String((own.find(x => id && N(x.entity_in) === id) || {}).value ?? '').trim(), day = id => (DAY.test(of(id).slice(0, 10)) ? of(id).slice(0, 10) : ''), who = own.map(x => N(x.entity_in)).find(id => people.has(id)) || 0;
      const from = day(k.from), to = day(k.to), week = /^[0-6]$/.test(of(k.each)) ? N(of(k.each)) : undefined;
      return who && (from || week !== undefined) ? { id: N(r.id), tag: r.hashtag, who, by: N(r.creator), ...(week !== undefined ? { week } : { from, to: to > from ? to : from }) } : null; }).filter(Boolean);
  });
  // those that count: written by the person, or by whoever runs a space they are in
  async function standing() { const p = await spaces.now(); return (await all()).filter(x => x.by === x.who || runs(p, x.by, x.who)); }
  /** Who is off when: a function of somebody and a day */
  async function offs() { const of = new Map(); for (const x of await standing()) of.set(x.who, [...(of.get(x.who) || []), x]); return (who, day) => (of.get(N(who)) || []).some(x => holds(x, day)); }

  /* Who has the work of a day at a home: `await ask(g, city, day, has)`, as onDuty says it. `g`: whom its field names, { id: the space, named: [{ id, handle }] }; `has`: who has it now, by handle. `from`, `to`: the days it is asked of; `homes()`: every home there
     is, as { city, g }, so that whoever cleans another home in that city can do it. What everybody has on those days is read once, when it is first needed, and what is given meanwhile is added to it, so that the cleanings of a day do not all go to one person */
  function duty(me, { from, to, homes }) {
    let off = null, there = null, has$ = null; const beside = new Map(), keyOf = (h, day) => low(h) + ' ' + day, have = (h, day) => has$.get(keyOf(h, day)) || [0, 0];
    const read = async ids => { const got = (await tasks.mapped(me, { near: ids, from, to }).catch(() => ({ tasks: [] }))).tasks.filter(t => !t.closed), min = await minutesOf(got.map(t => t.id)); has$ = new Map(); for (const t of got) for (const u of t.people) { const h = have(u.handle, t.due.slice(0, 10)); has$.set(keyOf(u.handle, t.due.slice(0, 10)), [h[0] + 1, h[1] + (min.get(t.id) || 0)]); } };
    return async (g, city, day, has = []) => {
      off = off || await offs(); const is = id => off(id, day); if (!g || !g.named.some(x => is(x.id))) return { who: g ? g.named : [], off: [], next: false };
      if (!there) { there = (await homes()).filter(h => h.g); await read([...new Set(there.map(h => h.g.id))]); }
      const near = g.id + ' ' + low(city); if (!beside.has(near)) {
        const p = await spaces.now(), t = p.byId.get(g.id), own = t ? [...await accounts([...t.people.keys()])].filter(id => !spaces.stand(p, id).runs.has(t.id)) : [];
        beside.set(near, [(own.length ? await named(own) : []).map(u => ({ id: N(u.id), handle: u.handle, name: u.name })), [...new Map(!city ? [] : there.filter(h => low(h.city) === low(city)).flatMap(h => h.g.named).map(x => [x.id, x])).values()]]); }
      const list = beside.get(near), got = onDuty({ named: g.named, off: is, has, beside: list, load: id => have((list.flat().find(x => x.id === id) || {}).handle, day) }), [one] = got.who;
      if (got.next && one && !has.map(low).includes(low(one.handle))) { const h = have(one.handle, day); has$.set(keyOf(one.handle, day), [h[0] + 1, h[1]]); } return got;
    };
  }
  /** What the window of a task says besides: `away`, the handles of those who are off on the day it is due, of whoever the reader shares a space with or runs; and `instead`, in whose place somebody has it (@InPlaceOf) @param {any} me @param {any} t a task, as tasks.one gives it */
  async function beside(me, t) {
    if (!me || !t || t.done || !t.hashtag) return t; const day = String(t.due || '').slice(0, 10), { place } = await at(), [u] = place ? await named([place]) : [], m = u && new RegExp('^[ \\t]*@' + u.handle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '((?:[ \\t]+@[A-Za-z0-9_.]+)+)[ \\t]*$', 'im').exec(String(t.text || '')), whose = m ? m[1].split(/\s+/).filter(Boolean).map(low) : [];
    const list = DAY.test(day) ? (await standing()).filter(x => holds(x, day)) : []; if (!list.length && !whose.length) return t; const p = await spaces.now(), { opens, runs: run } = spaces.stand(p, me.id), near = new Set(list.map(x => x.who).filter(id => id === N(me.id) || [...p.byId.values()].some(s => s.people.has(id) && (opens.has(s.id) || run.has(s.id)))));
    return { ...t, away: near.size ? (await named([...near])).map(x => x.handle) : undefined, instead: whose.length ? (await mench.entities(q, { named: whose }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).map(x => ({ handle: x.handle, name: x.name, cover: x.cover })) : undefined };
  }
  // the minutes each of these tasks should take
  async function minutesOf(ids) { const { takes } = await at(); return new Map(ids.length && takes ? (await mench.links(q, { entity_type: MENTION, entity_in: takes, intent_in: ids, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.value', 'l.id')).map(l => [N(l.intent_in), N(l.value) || 0]) : []); }

  /* GET /api/workload?from=2027-01-04: { today, days, most: the minutes a day is full with, runs: whether the reader runs a space, people: [{ h, t, cover, me, may: whether the reader says when they are off, late, open, none: how many with no due date, minutes, days:
     [{ n, min, off }], off: [their times off that are not over, { tag, from, to, week, mine }] }], free: the same of what nobody has, tasks: what is late or due on one of these days, [{ h, t, due, start, state, late, min, s, who }] } */
  async function page(site, me, { from = '' } = {}) {
    if (!me) return { signin: true }; await warns.look(); const got = await tasks.list(site, me); if (!got.tasks) return got;
    const p = await spaces.now(), { opens, runs: all$ } = spaces.stand(p, me.id), mine = [...all$].filter(id => opens.has(id) && p.byId.get(id) && !p.byId.get(id).archived), today = zones.dayIn((await zones.now(q)).site, now()), first = validDay(from) ? from : today, days = Array.from({ length: WEEK }, (_, i) => plus(first, i));
    const who = (await named([...new Set([me.id, ...await accounts(mine.flatMap(id => [...p.byId.get(id).people.keys()]))])])).map(u => ({ id: N(u.id), h: u.handle, t: u.name, cover: u.cover })), open = got.tasks.filter(t => !t.done && !t.archived), min = await minutesOf(open.map(t => t.id)), times = await standing();
    const told = open.filter(t => Openings.reads(t) && t.people.length), [waits, clocks] = await Promise.all([unopened(me, told.map(t => N(t.id))).catch(() => new Map()), running(who.map(u => u.id)).catch(() => [])]), byId = new Map(got.tasks.map(t => [N(t.id), t]));
    const notYet = u => told.filter(t => (waits.get(N(t.id)) || []).some(h => low(h) === low(u.h)) && t.people.some(x => low(x.handle) === low(u.h))).length || undefined, onNow = u => { const c = clocks.filter(x => x.who === u.id).pop(), t = c && byId.get(N(c.task)); return t ? { h: t.hashtag, t: t.title, since: c.start } : undefined; };
    const late = warns.of('tasks'), dayOf = t => String(t.due || '').slice(0, 10), isLate = t => !!t.due && late.says({ past: apart(dayOf(t), today) }).includes('late'), sum = list => list.reduce((n, t) => n + (min.get(t.id) || 0), 0);
    const line = its => { const on = days.map(d => its.filter(t => dayOf(t) === d && !isLate(t))); return { late: its.filter(isLate).length, open: its.length, none: its.filter(t => !t.due).length, minutes: sum(on.flat()), days: on.map(list => ({ n: list.length, min: sum(list) })) }; };
    const people = who.map(u => { const l = line(open.filter(t => t.people.some(x => low(x.handle) === low(u.h)))), own = times.filter(x => x.who === u.id);
      return { h: u.h, t: u.t, cover: u.cover, me: u.id === me.id || undefined, may: u.id === me.id || runs(p, me.id, u.id) || undefined, now: onNow(u), unseen: notYet(u), ...l, days: l.days.map((d, i) => ({ ...d, off: own.some(x => holds(x, days[i])) || undefined })), off: own.filter(x => x.week !== undefined || x.to >= today).map(x => ({ tag: x.tag, from: x.from, to: x.to, week: x.week, mine: x.by === me.id || undefined })) }; });
    people.sort((a, b) => b.late - a.late || b.minutes - a.minutes || b.open - a.open || a.t.localeCompare(b.t));
    const nobody = mine.length ? open.filter(t => t.unassigned && t.space) : [], shown = [...open.filter(t => t.people.length), ...nobody].filter(t => isLate(t) || days.includes(dayOf(t)));
    return { ok: true, today, days, most: MAY.hours * 60, people, free: nobody.length ? line(nobody) : undefined, runs: mine.length > 0 || undefined,
      tasks: shown.map(t => ({ h: t.hashtag, t: t.title, due: t.due, start: t.start || undefined, state: t.state, late: isLate(t) || undefined, min: min.get(t.id) || undefined, s: t.space ? t.space.name : undefined, who: t.people.map(x => x.handle) })).sort((a, b) => a.due.localeCompare(b.due)) };
  }

  /* POST /api/workload { do: 'off', who, from, to }, or { do: 'off', who, week: 0 to 6 }: somebody is off;  { do: 'back', tag, confirmed }: that is taken back, by whoever wrote it */
  async function set(site, me, body = {}) {
    if (!me || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); const p = await spaces.now(), k = await at();
    if (body.do === 'back') {
      const x = (await all()).find(o => low(o.tag) === low(body.tag)); if (!x) throw new Say(Sx('SayThatTimeOffIsGoneAlready', "That time off is gone already"));
      if (x.by !== me.id) throw new Refuse(Sx('SayOnlyWhoeverWroteATimeOffTakesItBack', "Only whoever wrote a time off takes it back")); if (body.confirmed !== true) throw new Say(Sx('SayConfirmThatFirst', "Confirm that first"));
      await remove(site, me, x.id, x.tag); log('[workload] member ' + me.id + ' took back a time off of entity ' + x.who); return { ok: true };
    }
    if (body.do !== 'off' || !k.off) throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    const [u] = await mench.entities(q, { named: low(body.who) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), id = u ? N(u.id) : 0; if (!id || !(await accounts([id])).has(id)) throw new Say(Sx('SayChooseSomebody', "Choose somebody"));
    if (id !== me.id && !runs(p, me.id, id)) throw new Refuse(Sx('SayOnlyTheyOrWhoeverRunsASpaceTheyAreInSaysWhen33se', "Only they, or whoever runs {a space} they are in, says when they are off"));
    const week = /^[0-6]$/.test(String(body.week ?? '')) ? N(body.week) : undefined, from = String(body.from || ''), to = String(body.to || '') || from, have = (await standing()).filter(x => x.who === id);
    if (week === undefined && (!validDay(from) || !validDay(to) || to < from)) throw new Say(Sx('SayChooseTheFirstAndTheLastDay', "Choose the first and the last day")); if (week === undefined && apart(from, to) >= MAY.days) throw new Say(Sx('SayThatIsMoreThanDaysAtOnce71et', "That is more than {} days at once", MAY.days));
    if (have.length >= MAY.each) throw new Say(Sx('SayTheyHaveTimesOffAlreadyTakeSomeBackFirst2qpi', "They have {} times off already. Take some back first", have.length)); if (have.some(x => (week !== undefined ? x.week === week : !!x.from && x.from <= from && x.to >= to))) return { ok: true, had: true };
    const title = week !== undefined ? Sx('SayIsOffEvery95s3', "{} is off every {}", u.name, said(plus('2027-01-03', week), { weekday: 'long' })) : from === to ? Sx('SayIsOffOn9wac', "{} is off on {}", u.name, said(from)) : Sx('SayIsOffFromTo3077', "{} is off from {} to {}", u.name, said(from), said(to));
    // who reads it: they, and the people of the highest of the spaces they are in, of those the writer opens
    const { opens } = spaces.stand(p, me.id), theirs = [...p.byId.values()].filter(t => t.people.has(id) && opens.has(t.id) && !t.archived), top = theirs.filter(t => !spaces.above(p, t.id).some(a => theirs.some(x => x.id === N(a)))), handles = new Map((await named([k.off, k.from, k.to, k.each].filter(Boolean))).map(x => [N(x.id), x.handle])), says = (key, v) => '@' + handles.get(k[key]) + (v === undefined ? '' : ' ' + v);
    const got = await publish(site, me, [title, says('off'), '@' + u.handle, ...(week !== undefined ? [says('each', week)] : [says('from', from), says('to', to)]), ';@' + u.handle, ...top.map(t => ';@' + t.handle)].join('\n'));
    log('[workload] member ' + me.id + ' said when entity ' + id + ' is off'); return { ok: true, tag: got.hashtag };
  }
  return { page, set, offs, duty, beside };
};
Object.assign(module.exports, { holds, onDuty });
