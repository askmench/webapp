// App 44349 on mench.com: Calendar (@calendar). The calendar (@calendar, /calendar): every date on the ledger that bears on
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
// A range asked for with `mark` holds every event, each saying whether it is over; the page grays what the choice leaves
// aside. Each setting is an entity under @CalendarSettings and its choices the entities under it (apps/44349.menus.js);
// a member's choice is a link from the choice to them, written by them, the newest standing. With none, the one the ledger marks as default, or the first.
const together = require('../together');
const { INCLUDE, VOID, MENTION, INCLUDES_ANY, INCLUDES_ALL } = require('../ids');
const Sx = require('../say');
const { Say } = require('../publish'), given = require('../given');      // which marks give a task
// Beside them stand the events of the calendars a member connected (apps/44349.events.js), counted with the rest.
module.exports = ({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, born, menu = async () => null, mineOpen = async () => '', events = null }) => {
  const MARKS = () => [MENTION, INCLUDES_ANY, INCLUDES_ALL, ...given.TYPES()];          // Mention, ;@, :@, and the two that give a task (_@ and =@): the ways an intent names a member
  const DAY = /^\d{4}-\d{2}-\d{2}$/, N = Number;
  const isOpen = at => OPEN.replace('$L', at);
  const dateOf = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || '').trim()); return m ? { date: m[1], time: m[2] || '' } : null; };

  const SHOWS = ['upcoming', 'past', 'all'], dayOf = d => DAY.test(d || '') ? d : new Date().toISOString().slice(0, 10);      // the member's own day, as their page says it
  // an intent `p` that bears on the member: theirs, or one that names them and that they may open. Asked of the intents the dated links
  // are on, never the other way round: a member may have written tens of thousands of intents, and the dates are few.
  // (asked each time: what stands under a space, and which mark gives a task, are read from the ledger once the site is up)
  const BEARS = () => `(p.creator = $1 OR (EXISTS (SELECT 1 FROM mench.links m WHERE m.intent_in = p.id AND m.entity_in = $1 AND m.type = ANY($2::bigint[]) AND m.entity_out IS NULL AND m.intent_out IS NULL) AND ((${isOpen('$3')}) OR ${GRANTED('p', '$1')})))`;
  // (in the words of the index links_dated, which holds the links whose value is a date, by their day)
  const DATED = `l.entity_out IS NULL AND l.intent_out IS NULL AND l.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'`;
  // Only tasks: `only` 'tasks' keeps the events that are tasks, the intents that reference @todo, as the calendar already
  // marks them. The link is @TaskCalendar under @tasks; its number is this count's upcoming.
  // And only the member's own open ones: given to them, not done, not put away, as Tasks itself says it (apps/3897375.js,
  // mineOpen). The number and what opens behind it are one question. One is overdue when the day it is due is past, as Tasks
  // says it: one that could start earlier and is due on no day is neither overdue nor still to come.
  const ONLY = ['tasks'];
  const taskOf = (col, at) => `EXISTS (SELECT 1 FROM mench.links t WHERE t.intent_in = ${col} AND t.entity_in = ${at} AND t.entity_out IS NULL AND t.intent_out IS NULL)`;
  // How many events the member has: all of them, those not yet over on their day, and those that are
  async function counts(site, me, today, only) {
    if (!me) return { all: 0, upcoming: 0, past: 0 };
    only = ONLY.includes(only) ? only : '';
    const { todo = 0, duedate = 0 } = only ? await born.idsOf(q, ['todo', 'DueDate']) : {};
    if (only && !todo) return { all: 0, upcoming: 0, past: 0 };
    const own = todo ? await mineOpen('p.id', '$1') : '';
    // (only tasks: the dated links are kept to those of tasks before they are grouped, which is most of what it costs)
    const [c] = await q(`WITH d AS (SELECT l.intent_in AS id, max(left(l.value, 10)) AS last${todo ? ', max(left(l.value, 10)) FILTER (WHERE l.entity_in = $6) AS due' : ''} FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.intent_in IS NOT NULL AND ${DATED}${todo ? ' AND ' + taskOf('l.intent_in', '$5') : ''} GROUP BY l.intent_in)
      SELECT count(*)::int AS all, count(*) FILTER (WHERE d.last >= $4${todo ? ' AND coalesce(d.due, $4) >= $4' : ''})::int AS upcoming, count(*) FILTER (WHERE ${todo ? 'd.due' : 'd.last'} < $4)::int AS past FROM d JOIN mench.intents p ON p.id = d.id
      WHERE ${BEARS()}${own ? ' AND ' + own : ''}`, [me.id, MARKS(), LIMITS, dayOf(today), ...(todo ? [todo, duedate || 0] : [])]);
    const e = events && !only ? await events.counts(me, dayOf(today)) : { all: 0, upcoming: 0 };
    return { all: c.all + e.all, upcoming: c.upcoming + e.upcoming, past: c.past + e.all - e.upcoming };
  }

  // A member's calendar settings: { weekStart, opens, hour12, weekends, dayFrom, past, written, weekNumbers, chosen: { setting: choice } }, each by what the
  // code calls it (apps/44349.menus.js). `menu`: a menu as the ledger has it now
  const setOf = async () => ((await menu('CalendarSettings')) || { kids: [] }).kids.filter(s => s.key).map(s => ({ key: s.key, choices: s.kids.filter(c => c.key !== undefined) })).filter(s => s.choices.length);
  const mineOf = (run, me, choices) => run(`SELECT id, entity_in FROM mench.links WHERE type = ${INCLUDE} AND entity_out = $1 AND creator = $1 AND entity_in = ANY($2::bigint[]) AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [me.id, choices.map(c => c.id)]);
  async function settings(me) {
    const all = await setOf(), rows = me && all.length ? await mineOf(q, me, all.flatMap(s => s.choices)) : [], chosen = {};
    for (const s of all) { const mine = rows.map(r => N(r.entity_in)).filter(x => s.choices.some(c => c.id === x)).pop(); chosen[s.key] = (s.choices.find(c => c.id === mine) || s.choices.find(c => c.first) || s.choices[0]).key; }
    const whole = (v, most, or) => /^\d{1,2}$/.test(v || '') && N(v) <= most ? N(v) : or, shown = k => chosen[k] !== 'hidden';
    return { weekStart: whole(chosen.weekStart, 6, 0), opens: chosen.opens || 'month', hour12: chosen.hours !== '24', weekends: shown('weekends'), dayFrom: whole(chosen.dayFrom, 23, 7), past: chosen.past || 'gray', written: shown('written'), weekNumbers: chosen.weekNumbers === 'shown', chosen };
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
        for (const l of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]);
        await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [site.id, me.id, INCLUDE, c.id, me.id]);
      }
    });
    return { ok: true, settings: await settings(me) };
  }

  async function range(site, me, from, to, show, today, mark, only) {
    if (!me) return null;
    only = ONLY.includes(only) ? only : '';
    show = SHOWS.includes(show) ? show : 'all'; today = dayOf(today);
    if (!DAY.test(from || '') || !DAY.test(to || '') || from > to) throw new Say(Sx('SayARangeIsTwoDatesTheFirstNotAfterTheSecond3mga', "A range is two dates, the first not after the second"));
    if ((new Date(to) - new Date(from)) / 86400000 > 120) throw new Say(Sx('SayACalendarReadsAtMostFourMonthsAtATime', "{A calendar} reads at most four months at a time"));
    const { todo = 0, duedate = 0 } = await born.idsOf(q, ['todo', 'DueDate']), own = only ? await mineOpen('p.id', '$1') : '';
    const plain = await q(`SELECT l.id, l.intent_in, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in JOIN mench.entities u ON u.id = l.entity_in
      WHERE ${DATED} AND left(l.value, 10) >= $4 AND left(l.value, 10) <= $5 AND ${BEARS()}${only ? ' AND ' +
      taskOf('l.intent_in', '$6') : ''}${own ? ' AND ' + own : ''}`,
      [me.id, MARKS(), LIMITS, from, to, ...(only ? [todo || 0] : [])]);
    // each event's last day, read over all its dates and not only those in this range: that is what says whether it is over; of the tasks alone, the day it is due
    const lastOf = new Map((plain.length ? await q(`SELECT l.intent_in, max(left(l.value, 10)) AS last FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.intent_in = ANY($1::bigint[]) AND ${DATED}${only ? ' AND l.entity_in = $2' : ''} GROUP BY l.intent_in`, [[...new Set(plain.map(r => N(r.intent_in)))], ...(only ? [duedate || 0] : [])]) : []).map(r => [N(r.intent_in), r.last]));
    const overOf = r => (lastOf.get(N(r.intent_in)) || today) < today;
    const keeps = r => mark || show === 'all' || !overOf(r) === (show === 'upcoming');
    const dated = [];
    for (const r of plain) { const d = dateOf(r.value); if (d && keeps(r)) dated.push({ ...r, ...d, over: overOf(r) }); }
    // the intents they wrote in the range, by the day they were written
    // (an intent that was written is in the past by what it is: not shown among the upcoming)
    // (and none when only tasks are asked for: an intent written on a day is not a task on that day)
    const wrote = (show === 'upcoming' && !mark) || only ? [] : await q(`SELECT p.id, c.time AS at FROM mench.intents p JOIN mench.chains c ON c.id = p.id WHERE p.creator = $1 AND c.time >= $2::date - 1 AND c.time < $3::date + 2 ORDER BY p.id DESC LIMIT 600`, [me.id, from, to]);
    const ids = [...new Set([...dated.map(r => N(r.intent_in)), ...wrote.map(r => N(r.id))])];
    const cards = new Map((ids.length ? await present(await q(`SELECT ${CARD} FROM mench.intents p WHERE p.id = ANY($1::bigint[])`, [ids])) : []).map(c => [N(c.id), c]));
    const tasky = new Set(todo && ids.length ? (await q(`SELECT DISTINCT intent_in FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND entity_in = $2 AND entity_out IS NULL AND intent_out IS NULL`, [ids, todo])).map(r => N(r.intent_in)) : []);
    const intentOf = id => { const c = cards.get(N(id)); return c ? { hashtag: c.hashtag, title: c.closed ? '' : (c.title || ''), closed: !!c.closed, task: tasky.has(N(id)) || undefined, mine: c.author && c.author.id === me.id } : null; };
    const items = [];
    for (const r of dated) { const intent = intentOf(r.intent_in); if (intent) items.push({ kind: 'date', date: r.date, time: r.time, field: { handle: r.handle, name: r.name || r.handle, cover: r.cover }, intent, over: r.over }); }
    for (const r of wrote) { const intent = intentOf(r.id), at = new Date(r.at); if (intent) items.push({ kind: 'posted', at: at.toISOString(), intent, over: true }); }
    const more = events && !only ? await events.range(me, from, to, today) : { items: [] }; for (const x of more.items) if (mark || show === 'all' || !x.over === (show === 'upcoming')) items.push(x);
    return { from, to, show, today, ...(only ? { only } : {}), counts: await counts(site, me, today, only), items, ...(more.connected ? { connected: more.connected, own: more.own } : {}), ...(mark ? { marked: true, settings: await settings(me) } : {}) };
  }
  return { range, counts, settings, choose };
};
