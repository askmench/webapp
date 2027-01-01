// https://mench.com/@11663436 Day Plan
// App 11663436 on mench.com: Day Plan (@DayPlan): who goes where on a day, and in which order. What Mench is, in full: https://mench.com/about
'use strict';
/* The tasks of one day that are about a home, of everybody the reader works with. A cleaning company is in a project of its own, and every manager it cleans for names that project in the cleaning task group of their homes: so the cleanings of all
   of them stand in Tasks beside one another, and here as one plan. What is worked out of them (who goes first where, how far it is, who should take what nobody has) is worked out on the page (11663436.page.js), and nothing of it is kept but this:

     when somebody is to begin    the task stands on the list @PlannedTasks from whoever has it, and the link says the day and the hour: 2027-01-02 13:15. When a task may begin and has to be done stays what its dates say, which follow the stay.
                                  It counts while that person has the task and the task is still on that day. Given to somebody else, or moved with its guest, it has no hour again

     which tasks    those the reader finds in Tasks (apps/3897375.js) that name a home and say an hour or how long they take, as a cleaning does, on the day they are due. One that says neither is done whenever somebody gets to it. A cancelled one, one that was put away, and one a stranger gave that waits for a yes are none
     the home       read as whoever wrote the task has it, whose home it is: the company that cleans it reads nothing of a manager's booking system. Of it are told what it is called, its city, and who comes next that day, as how many guests and never who.
                    Where it stands on the map is told to whoever has the task or gives it, for the way from one to the next: the building, and no door, no code and no way in (apps/7691979.wayin.js tells that, on the day)
     who may        whoever gives a task (its writer, and whoever runs its project) says who has it and when they begin. Whoever has it says when they begin. What a plan changes is changed as Tasks changes it, one task after another, so each new one is told as any is */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), ID = require('../ids'), { LISTED_INTENT: LISTED } = ID;
const Sx = require('../say');
const N = Number, MAY = require('../numbers')({ tasks: 'TasksInOneDayPlan' });
const DAY = /^\d{4}-\d{2}-\d{2}$/, CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/, low = v => String(v || '').replace(/^[@#]/, '').toLowerCase(), BARE = { entity_out: mench.NONE, intent_out: mench.NONE };
const dayOf = v => (/^\d{4}-\d{2}-\d{2}/.exec(String(v || '')) || [''])[0], hourOf = v => (/^\d{4}-\d{2}-\d{2}[ T](\d{2}:\d{2})/.exec(String(v || '')) || ['', ''])[1];
/** the day a task is planned for: the one it is due, or else the one it may begin @param {{ due?: string, start?: string }} t */
const dayFor = t => dayOf(t.due) || dayOf(t.start);

/** `tasks`: Tasks (apps/3897375.js); `portfolio`: the homes of whoever connected them (apps/3900176.js); `homes`: those of a member's projects (apps/3900242.homes.js); `memberAs`: a member by their number; `offs`: who is off when (Workload, apps/11662710.js) */
module.exports = ({ q, pool, tasks, portfolio, homes, memberAs, offs = async () => () => false, now = Date.now, log = () => {} }) => {
  // the homes as each of these has them, read side by side: Map(a member's number → { w, book }), and whether one is still being read
  async function booksOf(writers) {
    const books = new Map(), got = await Promise.all([...new Set(writers)].map(async id => { const w = await memberAs(id).catch(() => null), book = w && await portfolio.stays(w, { wait: 8000 }); return { id, w, book }; }));
    for (const b of got) books.set(b.id, b); return { books, late: got.some(b => b.w && !b.book) };
  }
  /** GET /api/dayplan?day=2027-01-02 → { ok, day, loading, spaces: [{ handle, name, cover, runs, members }], stops: [{ task, title, state, space, by, people, start, due, minutes, home, city, at: [lat, lng], next: how many guests come that day, planned: { handle: '13:15' }, give, mine }], away: the handles of those among the members who are off that day }
      @param {any} site @param {any} me @param {string} wanted */
  async function page(site, me, wanted) {
    const day = DAY.test(wanted) ? wanted : new Date(now()).toISOString().slice(0, 10), got = await tasks.list(site, me); if (!got.tasks) return got;
    const its = got.tasks.filter(t => !t.archived && !t.asks && t.state !== 'Cancelled' && dayFor(t) === day).slice(0, MAY.tasks), ids = its.map(t => t.id), none = { ok: true, day, spaces: [], stops: [] }; if (!ids.length) return none;
    const k = await born.idsOf(q, ['EstimatedMinutes', 'PlannedTasks', 'PMSLatitude', 'PMSLongitude', 'PMSCity']), refs = new Map(ids.map(id => [id, []])), by = new Map((await mench.intents(q, { id: ids }, 'id, entity_creator AS creator')).map(r => [N(r.id), N(r.creator)]));
    for (const l of await mench.links(q, { intent_in: ids, entity_in: mench.SOME, ...BARE }, 'l.intent_in, l.entity_in, l.value', 'l.id')) refs.get(N(l.intent_in)).push({ u: N(l.entity_in), v: l.value });
    const planned = new Map(ids.map(id => [id, []]));
    if (k.plannedtasks) for (const p of await mench.links(q, { with: { u: 'entity_in' }, entity_type: LISTED, entity_out: N(k.plannedtasks), intent_in: ids, intent_out: mench.NONE, value: mench.SOME }, 'l.intent_in, u.handle AS h, l.value', 'l.id')) {
      const hour = hourOf(p.value); if (dayOf(p.value) === day && hour) planned.get(N(p.intent_in)).push([p.h, hour]);
    }
    const { books, late } = await booksOf([...by.values()]), told = [['lat', k.pmslatitude], ['lng', k.pmslongitude], ['city', k.pmscity]].filter(f => f[1]).map(([name, id]) => ({ id: N(id), name })), of = new Map();      // of: what a home says, asked once for each
    const homeOf = async t => {
      const names = refs.get(t.id).map(r => r.u), b = books.get(by.get(t.id)), place = b && b.book ? names.find(id => b.book.home(id)) : 0;
      if (!place) { const h = await homes.among(me, names); return h ? { t: h.t, city: h.city } : null; }
      const key = by.get(t.id) + ' ' + place; if (!of.has(key)) of.set(key, portfolio.fieldsSay(b.w, place, told, 8000)); const got$ = await of.get(key); if (!got$) return null;
      const says = Object.fromEntries(got$.says.map(x => [x.name, x.says])), home = b.book.home(place), next = b.book.stays.find(s => s.home === home && s.taken && s.in === day), at = [N(says.lat), N(says.lng)];
      return { id: home, t: got$.title, city: says.city, next: next ? next.guests || true : undefined, at: says.lat && says.lng && at.every(Number.isFinite) ? at.map(x => Math.round(x * 1e4) / 1e4) : undefined };      // (to some ten metres)
    };
    const stops = []; for (const t of its) {
      const minutes = k.estimatedminutes ? refs.get(t.id).find(r => r.u === N(k.estimatedminutes) && N(r.v) > 0) : null, h = minutes || hourOf(t.start) || hourOf(t.due) ? await homeOf(t) : null; if (!h) continue; const theirs = new Set(t.people.map(u => low(u.handle)));
      stops.push({ task: t.hashtag, title: t.title, state: t.state, done: t.done, space: t.space ? t.space.handle : undefined, by: t.author.name || t.author.handle, people: t.people.map(({ handle, name, cover }) => ({ handle, name, cover })), start: dayOf(t.start) === day ? hourOf(t.start) : '', due: hourOf(t.due), minutes: minutes ? N(minutes.v) : undefined,
        home: h.t, place: h.id || undefined, city: h.city || undefined, next: h.next, at: t.give || t.forMe ? h.at : undefined, planned: Object.fromEntries(planned.get(t.id).filter(([handle]) => theirs.has(low(handle)))), give: t.give, mine: t.forMe });
    }
    const used = new Set(stops.map(s => low(s.space))), spaces = got.spaces.filter(w => used.has(low(w.handle))).map(w => ({ handle: w.handle, name: w.name, cover: w.cover, runs: w.runs, members: (w.members || []).map(({ handle, name, cover }) => ({ handle, name, cover })) }));
    const off = await offs(), folk = [...new Set(spaces.flatMap(w => w.members.map(u => low(u.handle))))], away = (folk.length ? await mench.entities(q, { named: folk }, 'id, handle') : []).filter(u => off(N(u.id), day)).map(u => u.handle);      // (of the people of a space the reader is in, who read it of one another)
    return { ok: true, day, loading: late || undefined, spaces, stops, away: away.length ? away : undefined };
  }

  /** POST /api/dayplan { day, stops: [{ task, who, at }] }: who has each from now on ('' for nobody), and when they begin ('13:15', or '' for no hour). What is not theirs to change is left and said → the page, with `gave`, `timed` and `left`: [{ title, why }]
      @param {any} site @param {any} me @param {any} body */
  async function plan(site, me, body = {}) {
    const day = String(body.day || ''), want = (Array.isArray(body.stops) ? body.stops : []).slice(0, MAY.tasks).map(s => ({ task: low(s && s.task), who: low(s && s.who), at: String((s && s.at) || '') })); if (!DAY.test(day) || !want.length || want.some(s => s.at && !CLOCK.test(s.at))) throw new pub.Say(Sx('SayThatWasNotReadable', "That was not readable"));
    const { plannedtasks: list } = await born.idsOf(q, ['PlannedTasks']), was = await page(site, me, day), left = [], facts = []; let gave = 0; if (!was.ok || !N(list)) throw new pub.Say(Sx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    for (const s of want) {
      const t = was.stops.find(x => low(x.task) === s.task), has = t && t.people.some(u => low(u.handle) === s.who), same = t && (s.who ? t.people.length === 1 && has : !t.people.length);
      if (!t) { left.push({ title: '#' + s.task, why: Sx('SayItIsNotOnThatDayAnyMore', "It is not on that day any more") }); continue; }
      if (!same && !has) { try { await tasks.assign(site, me, { task: t.task, people: s.who ? [s.who] : [] }); gave++; } catch (e) { if (!(e instanceof pub.Say)) throw e; left.push({ title: t.title, why: e.message }); continue; } }
      if (s.who && (t.give || low(me.handle) === s.who)) facts.push(s);
    }
    const rows = new Map((facts.length ? await mench.intents(q, { named: facts.map(f => f.task) }, 'id, lower(hashtag) AS h') : []).map(r => [r.h, N(r.id)])), people = new Map((facts.length ? await mench.entities(q, { named: [...new Set(facts.map(f => f.who))] }, 'id, lower(handle) AS h') : []).map(r => [r.h, N(r.id)]));
    const timed = facts.length ? await together(pool, run => mench.facts(run, site.id, me.id, facts.filter(f => rows.has(f.task) && people.has(f.who)).map(f => ({ type: LISTED, entity_in: people.get(f.who), entity_out: N(list), intent_in: rows.get(f.task), ...(f.at ? { value: day + ' ' + f.at } : { off: true }) })))) : 0;
    log('[day plan] member ' + me.id + ' planned ' + day + ': ' + gave + ' given, ' + timed + ' hours said' + (left.length ? ', ' + left.length + ' left as they were' : '')); return { ...(await page(site, me, day)), gave, timed, left };
  }
  return { page, plan };
};
const pub = require('../publish');
Object.assign(module.exports, { dayFor });
