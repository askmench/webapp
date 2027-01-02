// App 44349 on mench.com: Calendar (@calendar). The calendar (@calendar, /calendar): every date on Mench that bears on
// a member, as one browser of dates. Nothing is written to make it; it reads what is there:
//   a date on a link            the value of any link from an intent the member wrote, or that names them, or a task they are
//                               on, when that value is a date (YYYY-MM-DD, with a time if it has one): a task's due date,
//                               when it may start, any date a form asked for. The label is the entity the link is to.
//   an intent they wrote           the day it was written, as a lighter mark
// The values of a limited intent are read only by whoever may open it. Later, one calendar for a group (@AtlasCamp and its
// members) reads the same way from the group's intents; today each member sees their own.
//
// An event is an intent that bears on the member and carries at least one date. It runs from its first date to its last and is
// upcoming until its last day is over, so a stay that began last week and ends next week, or a task due tomorrow that could
// start yesterday, still counts. The number beside Calendar in the left menu is the member's upcoming events; the page
// opens on them alone, with Past and All beside, and says the same number.
//
// When a task may start and when it is due are one window of time. With an hour at both ends and less than a day between them
// (@HoursShownAsOneBlock) it comes once, from its start to when it is due (time, until; and starts, ends: the whole of it, where
// midnight lies between, a part on each day). On one day without both hours it comes once too, as what is due that day.
// Further apart, the start and the due date come each on its own day.
//
// A range asked for with `mark` holds every event, each saying whether it is over; the page grays what the choice leaves
// aside. Each setting is an entity under @CalendarSettings and its choices the entities under it (apps/44349.menus.js);
// a member's choice is a link from the choice to them, written by them, the newest standing. With none, the one Mench marks as default, or the first.
const mench = require('../interactions');
const together = require('../together');
const { INCLUDE, REMOVAL, MENTION } = require('../ids'), limits = require('../limits');
const Sx = require('../say');
const HOURS = require('../numbers')({ block: 'HoursShownAsOneBlock' }), READS = require('../numbers')({ days: 'DaysOfACalendarAtOnce' });
const { Say } = require('../publish'), given = require('../given'), warns = require('./7949897');      // which marks give a task; and from which day past its own one is late, as a rule on Mench says
// Beside them stand the events of the calendars a member connected (apps/44349.events.js), counted with the rest.
module.exports = ({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, born, menu = async () => null, mineOpen = async () => '', events = null }) => {
  const MARKS = () => [MENTION, ...limits.of({ by: 'entity', out: false }), ...given.TYPES()];          // Mention, ;@, :@, and the two that put somebody on a task (+@ gives it, _@ makes them its administrator): the ways an intent names a member
  const DAY = /^\d{4}-\d{2}-\d{2}$/, N = Number;
  const isOpen = at => OPEN.replace('$L', at);
  const dateOf = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T]((?:[01]?\d|2[0-3]):[0-5]\d))?/.exec(String(v || '').trim()); return m ? { date: m[1], time: m[2] ? m[2].padStart(5, '0') : '' } : null; };
  const next = d => new Date(Date.parse(d + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10), moment = d => d.date + (d.time ? ' ' + d.time : '');
  // The window of time an intent says, where it says once when it may start and once when it is due: its parts, one for each of its days. None where the day it is due says it all; null where each of the two stands on its own day
  function windowOf(starts, dues) {
    const [a, z] = [starts, dues].map(l => l && l.length === 1 ? dateOf(l[0]) : null), at = d => Date.parse(d.date + 'T' + d.time + 'Z'), parts = []; if (!a || !z) return null;
    const wide = a.time && z.time ? (at(z) - at(a)) / 3600000 : a.date === z.date ? 0 : HOURS.block; if (wide < 0 || wide >= HOURS.block) return null;
    if (wide) for (let d = a.date; d <= z.date; d = next(d)) { const time = d === a.date ? a.time : '00:00', until = d === z.date ? z.time : '24:00'; if (time < until) parts.push({ date: d, time, until, starts: moment(a), ends: moment(z) }); }
    return parts;
  }

  const SHOWS = ['upcoming', 'past', 'all'], dayOf = d => DAY.test(d || '') ? d : new Date().toISOString().slice(0, 10);      // the member's own day, as their page says it
  // an intent `p` that bears on the member: theirs, or one that names them and that they may open. Asked of the intents the dated links
  // are on, never the other way round: a member may have written tens of thousands of intents, and the dates are few.
  // (asked each time: what stands under a space, and which mark gives a task, are read from Mench once the site is up)
  const BEARS = (me, who = ':me', marks = ':marks', limits = ':limits') => `(p.entity_creator = ${who} OR (EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_in = ${who} AND m.entity_type = ANY(${marks}::bigint[]) AND m.entity_out IS NULL AND m.intent_out IS NULL) AND ((${isOpen(limits)}) OR ${GRANTED('p', who, me.id)})))`;
  // (in the words of the index active_links_dated, which holds the links whose value is a date, by their day)
  const DATED = `l.entity_out IS NULL AND l.intent_out IS NULL AND l.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'`;
  // Only tasks: `only` 'tasks' keeps the events that are tasks, the intents that reference @todo, as the calendar already
  // marks them. The link is @TaskCalendar under @tasks; its number is this count's upcoming.
  // And only the member's own open ones: given to them, not done, not put away, as Tasks itself says it (apps/3897375.js,
  // mineOpen). The number and what opens behind it are one question. One is overdue as Tasks says it, once a rule calls it late
  // (apps/7949897.js): one that could start earlier and is due on no day is neither overdue nor still to come.
  const ONLY = ['tasks'];
  const taskOf = (col, at) => `EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = ${col} AND t.entity_in = ${at} AND t.entity_out IS NULL AND t.intent_out IS NULL)`;
  // How many events the member has: all of them, those not yet over on their day, and those that are
  async function counts(site, me, today, only) {
    if (!me) return { all: 0, upcoming: 0, past: 0 };
    only = ONLY.includes(only) ? only : '';
    const { todo = 0, duedate = 0 } = only ? await born.idsOf(q, ['todo', 'DueDate']) : {};
    if (only && !todo) return { all: 0, upcoming: 0, past: 0 };
    const own = todo ? await mineOpen('p.id', '$1', me) : '';
    // (only tasks: the dated links are kept to those of tasks before they are grouped, which is most of what it costs)
    const [c] = await q(`WITH d AS (SELECT l.intent_in AS id, max(left(l.value, 10)) AS last${todo ? ', max(left(l.value, 10)) FILTER (WHERE l.entity_in = $6) AS due' : ''} FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_in WHERE l.intent_in IS NOT NULL AND ${DATED}${todo ? ' AND ' + taskOf('l.intent_in', '$5') : ''} GROUP BY l.intent_in)
      SELECT count(*)::int AS all, count(*) FILTER (WHERE ${todo ? '(d.due >= $7 OR d.due IS NULL AND d.last >= $4)' : 'd.last >= $4'})::int AS upcoming, count(*) FILTER (WHERE ${todo ? 'd.due < $7' : 'd.last < $4'})::int AS past FROM d JOIN mench.active_intents p ON p.id = d.id
      WHERE ${BEARS(me, '$1', '$2', '$3')}${own ? ' AND ' + own : ''}`, [me.id, MARKS(), LIMITS, dayOf(today), ...(todo ? [todo, duedate || 0, warns.lateBefore(dayOf(today))] : [])]);
    const e = events && !only ? await events.counts(me, dayOf(today)) : { all: 0, upcoming: 0 };
    return { all: c.all + e.all, upcoming: c.upcoming + e.upcoming, past: c.past + e.all - e.upcoming };
  }

  // A member's calendar settings: { weekStart, opens, hour12, weekends, dayFrom, past, written, weekNumbers, chosen: { setting: choice } }, each by what the
  // code calls it (apps/44349.menus.js). `menu`: a menu as Mench has it now
  const setOf = async () => ((await menu('CalendarSettings')) || { kids: [] }).kids.filter(s => s.key).map(s => ({ key: s.key, choices: s.kids.filter(c => c.key !== undefined) })).filter(s => s.choices.length);
  const mineOf = (run, me, choices) => mench.links(run, { entity_type: INCLUDE, entity_out: me.id, entity_creator: me.id, entity_in: choices.map(c => c.id), alone: true }, 'id, entity_in', 'id');
  async function settings(me) {
    const all = await setOf(), rows = me && all.length ? await mineOf(q, me, all.flatMap(s => s.choices)) : [], chosen = {};
    for (const s of all) { const mine = rows.map(r => N(r.entity_in)).filter(x => s.choices.some(c => c.id === x)).pop(); chosen[s.key] = (s.choices.find(c => c.id === mine) || s.choices.find(c => c.first) || s.choices[0]).key; }
    const whole = (v, most, or) => /^\d{1,2}$/.test(v || '') && N(v) <= most ? N(v) : or, shown = k => chosen[k] !== 'hidden';
    return { weekStart: whole(chosen.weekStart, 6, 0), opens: chosen.opens || 'week', hour12: chosen.hours !== '24', weekends: shown('weekends'), dayFrom: whole(chosen.dayFrom, 23, 7), past: chosen.past || 'gray', written: shown('written'), weekNumbers: chosen.weekNumbers === 'shown', chosen };
  }
  // a member's choice for one setting: their earlier choice for it taken back, this one written, as them
  async function choose(site, me, { setting, choice } = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const all = await setOf(); if (!all.length) throw new Say(Sx('SayTheCalendarSettingsAreBeingPreparedTryAgainI69xy', "The {calendar} settings are being prepared. Try again in a minute"));
    const s = all.find(x => x.key === String(setting || '')), c = s && s.choices.find(x => x.key === String(choice ?? ''));
    if (!c) throw new Say(Sx('SayThatIsNotOneOfTheChoices', "That is not one of the choices"));
    await together(pool, async run => {
      const had = await mineOf(run, me, s.choices);
      if (!(had.length === 1 && N(had[0].entity_in) === c.id)) {
        for (const l of had) await mench.takeBack(run, site.id, me.id, N(l.id));
        await mench.write(run, site.id, me.id, INCLUDE, { entity_in: c.id, entity_out: me.id });
      }
    });
    return { ok: true, settings: await settings(me) };
  }

  async function range(site, me, from, to, show, today, mark, only) {
    if (!me) return null;
    only = ONLY.includes(only) ? only : '';
    show = SHOWS.includes(show) ? show : 'all'; today = dayOf(today);
    if (!from && !to) { const [y, m] = today.split('-').map(Number); from = today.slice(0, 8) + '01'; to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }      // asked for no days: the month it is
    if (!DAY.test(from || '') || !DAY.test(to || '') || from > to) throw new Say(Sx('SayARangeIsTwoDatesTheFirstNotAfterTheSecond3mga', "A range is two dates, the first not after the second"));
    if ((new Date(to) - new Date(from)) / 86400000 > READS.days) throw new Say(Sx('SayACalendarReadsAtMostDaysAtATime9e8b', "{A calendar} reads at most {} days at a time", READS.days));
    const { todo = 0, duedate = 0, startafter = 0 } = await born.idsOf(q, ['todo', 'DueDate', 'StartAfter']), own = only ? await mineOpen('p.id', ':me', me) : '';
    const plain = await mench.links(q, { with: { p: 'intent_in', u: 'entity_in' }, if: [DATED, 'left(l.value, 10) >= :from AND left(l.value, 10) <= :to', BEARS(me), ...(only ? [taskOf('l.intent_in', ':todo')] : []), ...(own ? [own] : [])].join(' AND '), given: { me: me.id, marks: MARKS(), limits: LIMITS, from, to, todo: todo || 0 } },
      `l.id, l.intent_in, l.value, l.entity_in AS field, u.handle, u.name, coalesce(u.cover, '') AS cover`);
    // each event's last day, read over all its dates and not only those in this range: that is what says whether it is over; of the tasks alone, the day it is due. And its window of time, whose other end may lie outside the range
    const whole = plain.length ? await mench.links(q, { with: { u: 'entity_in' }, intent_in: [...new Set(plain.map(r => N(r.intent_in)))], if: DATED, by: 'l.intent_in', given: { due: duedate || 0, start: startafter || 0 } }, `l.intent_in, max(left(l.value, 10))${only ? ' FILTER (WHERE l.entity_in = :due)' : ''} AS last, array_agg(l.value) FILTER (WHERE l.entity_in = :start) AS starts, array_agg(l.value) FILTER (WHERE l.entity_in = :due) AS dues`) : [];
    const lastOf = new Map(whole.map(r => [N(r.intent_in), r.last])), windows = new Map(whole.map(r => [N(r.intent_in), windowOf(r.starts, r.dues)]));
    const fields = [...windows.values()].some(w => w && w.length) ? new Map((await mench.entities(q, { id: [startafter, duedate] }, 'id, handle, name, cover')).map(u => [N(u.id), u])) : new Map();
    const ends = only ? warns.lateBefore(today) : today, overOf = r => (lastOf.get(N(r.intent_in)) || today) < ends;
    const keeps = r => mark || show === 'all' || !overOf(r) === (show === 'upcoming');
    const dated = [];
    const drawn = new Set();      // the windows that are in: each once, whichever of its two ends was read
    for (const r of plain) {
      const d = dateOf(r.value), id = N(r.intent_in), field = N(r.field), w = field === startafter || field === duedate ? windows.get(id) : null; if (!d || !keeps(r)) continue;
      if (!w) dated.push({ ...r, ...d, over: overOf(r) });
      else if (!w.length) { if (field === duedate) dated.push({ ...r, ...d, over: overOf(r) }); }
      else if (!drawn.has(id)) { drawn.add(id); const [a, z] = [fields.get(startafter), fields.get(duedate)];
        for (const p of w) if (p.date >= from && p.date <= to) dated.push({ ...r, ...p, handle: z.handle, name: (a.name || a.handle) + ' – ' + (z.name || z.handle), cover: z.cover || '', over: overOf(r) }); }
    }
    // the intents they wrote in the range, by the day they were written
    // (an intent that was written is in the past by what it is: not shown among the upcoming)
    // (and none when only tasks are asked for: an intent written on a day is not a task on that day)
    const wrote = (show === 'upcoming' && !mark) || only ? [] : await mench.intents(q, { with: { c: 'id' }, entity_creator: me.id, if: 'c.time >= :from::date - 1 AND c.time < :to::date + 2', given: { from, to } }, 'p.id, c.time AS at', 'p.id DESC', 600);
    const ids = [...new Set([...dated.map(r => N(r.intent_in)), ...wrote.map(r => N(r.id))])];
    const cards = new Map((ids.length ? await present(await mench.intents(q, { id: ids }, CARD)) : []).map(c => [N(c.id), c]));
    const tasky = new Set(todo && ids.length ? (await mench.links(q, { intent_in: ids, entity_in: todo, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => N(r.intent_in)) : []);
    const intentOf = id => { const c = cards.get(N(id)); return c ? { hashtag: c.hashtag, title: c.closed ? '' : (c.title || ''), closed: !!c.closed, task: tasky.has(N(id)) || undefined, mine: c.author && c.author.id === me.id } : null; };
    const items = [];
    for (const r of dated) { const intent = intentOf(r.intent_in); if (intent) items.push({ kind: 'date', date: r.date, time: r.time, ...(r.until ? { until: r.until, starts: r.starts, ends: r.ends } : {}), field: { handle: r.handle, name: r.name || r.handle, cover: r.cover }, intent, over: r.over }); }
    for (const r of wrote) { const intent = intentOf(r.id), at = new Date(r.at); if (intent) items.push({ kind: 'posted', at: at.toISOString(), intent, over: true }); }
    const more = events && !only ? await events.range(me, from, to, today) : { items: [] }; for (const x of more.items) if (mark || show === 'all' || !x.over === (show === 'upcoming')) items.push(x);
    return { from, to, show, today, ...(only ? { only } : {}), counts: await counts(site, me, today, only), items, ...(more.connected ? { connected: more.connected, own: more.own } : {}), ...(mark ? { marked: true, settings: await settings(me) } : {}) };
  }
  return { range, counts, settings, choose };
};
