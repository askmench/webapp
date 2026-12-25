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
// aside. Each setting is an entity under @CalendarSettings and its choices the entities under it (registry.js);
// a member's choice is a link from the choice to them, written by them, the newest standing. With none, the first choice.
const SETTINGS = [
  ['CalendarWeekStarts', 'weekStart', [['CalendarWeekStartsSunday', 0], ['CalendarWeekStartsMonday', 1], ['CalendarWeekStartsSaturday', 6]]],
  ['CalendarOpensOn', 'opens', [['CalendarOpensMonth', 'month'], ['CalendarOpensWeek', 'week'], ['CalendarOpensDay', 'day']]],
  ['CalendarTimeFormat', 'hour12', [['CalendarTime12Hour', true], ['CalendarTime24Hour', false]]],
  ['CalendarWeekends', 'weekends', [['CalendarWeekendsShown', true], ['CalendarWeekendsHidden', false]]],
  ['CalendarDayStartsAt', 'dayFrom', [['CalendarDayFrom7', 7], ['CalendarDayFrom6', 6], ['CalendarDayFrom8', 8], ['CalendarDayFrom9', 9], ['CalendarDayFromMidnight', 0]]],
  ['CalendarPastEvents', 'past', [['CalendarPastGray', 'gray'], ['CalendarPastHidden', 'hidden']]],
  ['CalendarWrittenPosts', 'written', [['CalendarWrittenShown', true], ['CalendarWrittenHidden', false]]],
  ['CalendarWeekNumbers', 'weekNumbers', [['CalendarWeekNumbersHidden', false], ['CalendarWeekNumbersShown', true]]]];
const together = require('../together');
const { INCLUDE, VOID, MENTION, INCLUDES_ANY, INCLUDES_ALL } = require('../ids');
const Sx = require('../say');
const { Say } = require('../publish'), given = require('../given');      // which marks give a task
// Beside them stand the events of the calendars a member connected (apps/44349.events.js), counted with the rest.
module.exports = ({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, born, mineOpen = async () => '', events = null }) => {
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
  // mineOpen). The number and what opens behind it are one question.
  const ONLY = ['tasks'];
  const taskOf = (col, at) => `EXISTS (SELECT 1 FROM mench.links t WHERE t.intent_in = ${col} AND t.entity_in = ${at} AND t.entity_out IS NULL AND t.intent_out IS NULL)`;
  // How many events the member has: all of them, those not yet over on their day, and those that are
  async function counts(site, me, today, only) {
    if (!me) return { all: 0, upcoming: 0, past: 0 };
    only = ONLY.includes(only) ? only : '';
    const todo = only === 'tasks' ? await born.idOf(q, 'todo') : 0;
    if (only === 'tasks' && !todo) return { all: 0, upcoming: 0, past: 0 };
    const own = todo ? await mineOpen('p.id', '$1') : '';
    // (only tasks: the dated links are kept to those of tasks before they are grouped, which is most of what it costs)
    const [c] = await q(`WITH d AS (SELECT l.intent_in AS id, max(left(l.value, 10)) AS last FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.intent_in IS NOT NULL AND ${DATED}${todo ? ' AND ' + taskOf('l.intent_in', '$5') : ''} GROUP BY l.intent_in)
      SELECT count(*)::int AS all, count(*) FILTER (WHERE d.last >= $4)::int AS upcoming FROM d JOIN mench.intents p ON p.id = d.id
      WHERE ${BEARS()}${own ? ' AND ' + own : ''}`, [me.id, MARKS(), LIMITS, dayOf(today), ...(todo ? [todo] : [])]);
    const e = events && !only ? await events.counts(me, dayOf(today)) : { all: 0, upcoming: 0 }, all = c.all + e.all, upcoming = c.upcoming + e.upcoming;
    return { all, upcoming, past: all - upcoming };
  }

  // A member's calendar settings: { weekStart, opens, hour12, weekends, dayFrom, past, written, weekNumbers, chosen: {
  // setting: choice } }
  const ALL = SETTINGS.flatMap(([h, , cs]) => [h, ...cs.map(c => c[0])]);
  async function settings(me) {
    const at = await born.idsOf(q, ALL).catch(() => ({})), id = h => N(at[h.toLowerCase()]) || 0;
    const choiceIds = SETTINGS.flatMap(([, , cs]) => cs.map(c => id(c[0]))).filter(Boolean);
    const rows = me && choiceIds.length ? await q(`SELECT entity_in FROM mench.links WHERE type = ${INCLUDE} AND entity_out = $1 AND creator = $1 AND entity_in = ANY($2::bigint[]) AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [me.id, choiceIds]) : [];
    const out = { chosen: {} };
    for (const [h, key, cs] of SETTINGS) {
      const mine = rows.map(r => N(r.entity_in)).filter(x => cs.some(c => id(c[0]) === x)).pop();
      const c = cs.find(c => id(c[0]) === mine) || cs[0];
      out[key] = c[1]; out.chosen[h] = c[0];
    }
    return out;
  }
  // a member's choice for one setting: their earlier choice for it taken back, this one written, as them
  async function choose(site, me, { setting, choice } = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const s = SETTINGS.find(x => x[0].toLowerCase() === String(setting || '').toLowerCase()), c = s && s[2].find(x => x[0].toLowerCase() === String(choice || '').toLowerCase());
    if (!c) throw new Say(Sx('SayThatIsNotOneOfTheChoices', "That is not one of the choices"));
    const at = await born.idsOf(q, [s[0], ...s[2].map(x => x[0])]), id = h => N(at[h.toLowerCase()]) || 0;
    if (!id(c[0])) throw new Say(Sx('SayTheCalendarSettingsAreBeingPreparedTryAgainI69xy', "The {calendar} settings are being prepared. Try again in a minute"));
    await together(pool, async run => {
      const had = await run(`SELECT id, entity_in FROM mench.links WHERE type = ${INCLUDE} AND entity_out = $1 AND creator = $1 AND entity_in = ANY($2::bigint[]) AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [me.id, s[2].map(x => id(x[0])).filter(Boolean)]);
      if (!(had.length === 1 && N(had[0].entity_in) === id(c[0]))) {
        for (const l of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]);
        await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [site.id, me.id, INCLUDE, id(c[0]), me.id]);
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
    const todo = await born.idOf(q, 'todo'), own = only === 'tasks' ? await mineOpen('p.id', '$1') : '';
    const plain = await q(`SELECT l.id, l.intent_in, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in JOIN mench.entities u ON u.id = l.entity_in
      WHERE ${DATED} AND left(l.value, 10) >= $4 AND left(l.value, 10) <= $5 AND ${BEARS()}${only === 'tasks' ? ' AND ' +
      taskOf('l.intent_in', '$6') : ''}${own ? ' AND ' + own : ''}`,
      [me.id, MARKS(), LIMITS, from, to, ...(only === 'tasks' ? [todo || 0] : [])]);
    // each event's last day, read over all its dates and not only those in this range: that is what says whether it is over
    const lastOf = new Map((plain.length ? await q(`SELECT l.intent_in, max(left(l.value, 10)) AS last FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.intent_in = ANY($1::bigint[]) AND ${DATED} GROUP BY l.intent_in`, [[...new Set(plain.map(r => N(r.intent_in)))]]) : []).map(r => [N(r.intent_in), r.last]));
    const overOf = r => (lastOf.get(N(r.intent_in)) || '') < today;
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
  return { range, counts, settings, choose, SETTINGS };
};
