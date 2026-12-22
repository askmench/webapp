// App 44349 on mench.com: Calendar (@calendar), as it was named on 15 December 2026. Until then this file was calendar.js.
// The calendar (@calendar, /calendar): every date on the ledger that bears on a member, as one browser of dates
// (Shervin, 7 December). Nothing is written to make it; it reads what is there:
//   a date on a link            the value of any link from a post the member wrote, or that names them, or a task they are
//                               on, when that value is a date (YYYY-MM-DD, with a time if it has one): a task's due date,
//                               when it may start, any date a form asked for. The label is the user the link is to.
//   a post they wrote           the day it was written, as a lighter mark
// The values of a limited post are read only by whoever may open it. Later, one calendar for a group (@AtlasCamp and its
// members) reads the same way from the group's posts; today each member sees their own.
//
// An event (Shervin, 13 December, 2:34 pm) is a post that bears on the member and carries at least one date. It runs from
// its first date to its last and is upcoming until its last day is over, so a stay that began last week and ends next
// week, or a task due tomorrow that could start yesterday, still counts. The number beside Calendar in the left menu is
// the member's upcoming events; the page opens on them alone, with Past and All beside, and says the same number.
//
// Shervin, 14 December 2026, 4:54 pm: "when you show the upcoming events by default, show all the past events as well. Just
// make them light gray ... If the user clicks on the past, then make the past clearly visible and make the future gray. If
// they select all, then you're going to show all clearly visible." A range asked for with `mark` holds every event, each
// saying whether it is over; the page grays what the choice leaves aside. And at 4:55 pm: "give the different views:
// daily, weekly, or monthly view. And allow each user to click on the customized calendar settings to get a range of 5 to
// 8 standard settings". Each setting is a user under @CalendarSettings and its choices the users under it (registry.js);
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
const given = require('../given');      // which marks give a task
module.exports = ({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, born, mineOpen = async () => '' }) => {
  const MARKS = () => [31835, 27984, 43513, ...given.TYPES()];          // Mention, ;@, :@, and the two that give a task (_@ and =@): the ways a post names a member
  const DAY = /^\d{4}-\d{2}-\d{2}$/, N = Number;
  const isOpen = at => OPEN.replace('$L', at);
  const dateOf = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || '').trim()); return m ? { date: m[1], time: m[2] || '' } : null; };

  const SHOWS = ['upcoming', 'past', 'all'], dayOf = d => DAY.test(d || '') ? d : new Date().toISOString().slice(0, 10);      // the member's own day, as their page says it
  // a post `p` that bears on the member: theirs, or one that names them and that they may open. Asked of the posts the dated links
  // are on, never the other way round: a member may have written tens of thousands of posts, and the dates are few.
  // (asked each time: what stands under a team, and which mark gives a task, are read from the ledger once the site is up)
  const BEARS = () => `(p.creator = $1 OR (EXISTS (SELECT 1 FROM mench.links m WHERE m.post_in = p.id AND m.user_in = $1 AND m.type = ANY($2::bigint[]) AND m.user_out IS NULL AND m.post_out IS NULL) AND ((${isOpen('$3')}) OR ${GRANTED('p', '$1')})))`;
  // (in the words of the index links_dated, which holds the links whose value is a date, by their day)
  const DATED = `l.user_out IS NULL AND l.post_out IS NULL AND l.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'`;
  // Only tasks (Shervin, 18 December 2026, 11:11 am: "In the Tasks app, at the end of the list ... add another link for
  // Calendar. That basically takes them to their Calendar view with all their future tasks that have been mapped on
  // Calendar, showing in the counter"): `only` 'tasks' keeps the events that are tasks, the posts that reference @todo, as
  // the calendar already marks them. The link is @TaskCalendar under @tasks; its number is this count's upcoming.
  // And only the member's own open ones (22 December 2026, 1:22 pm: "Count only a member's own open tasks in the Calendar
  // link ... Yes, do it"): given to them, not done, not put away, as Tasks itself says it (apps/3897375.js, mineOpen). The
  // number and what opens behind it are one question.
  const ONLY = ['tasks'];
  const taskOf = (col, at) => `EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = ${col} AND t.user_in = ${at} AND t.user_out IS NULL AND t.post_out IS NULL)`;
  // How many events the member has: all of them, those not yet over on their day, and those that are
  async function counts(site, me, today, only) {
    if (!me) return { all: 0, upcoming: 0, past: 0 };
    only = ONLY.includes(only) ? only : '';
    const todo = only === 'tasks' ? await born.idOf(q, 'todo') : 0;
    if (only === 'tasks' && !todo) return { all: 0, upcoming: 0, past: 0 };
    const own = todo ? await mineOpen('p.id', '$1') : '';
    // (only tasks: the dated links are kept to those of tasks before they are grouped, which is most of what it costs)
    const [c] = await q(`WITH d AS (SELECT l.post_in AS id, max(left(l.value, 10)) AS last FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in IS NOT NULL AND ${DATED}${todo ? ' AND ' + taskOf('l.post_in', '$5') : ''} GROUP BY l.post_in)
      SELECT count(*)::int AS all, count(*) FILTER (WHERE d.last >= $4)::int AS upcoming FROM d JOIN mench.posts p ON p.id = d.id
      WHERE ${BEARS()}${own ? ' AND ' + own : ''}`, [me.id, MARKS(), LIMITS, dayOf(today), ...(todo ? [todo] : [])]);
    return { all: c.all, upcoming: c.upcoming, past: c.all - c.upcoming };
  }

  // A member's calendar settings: { weekStart, opens, hour12, weekends, dayFrom, past, written, weekNumbers, chosen: { setting: choice } }
  const INCLUDE = 4230, VOID = 44395, ALL = SETTINGS.flatMap(([h, , cs]) => [h, ...cs.map(c => c[0])]);
  async function settings(me) {
    const at = await born.idsOf(q, ALL).catch(() => ({})), id = h => N(at[h.toLowerCase()]) || 0;
    const choiceIds = SETTINGS.flatMap(([, , cs]) => cs.map(c => id(c[0]))).filter(Boolean);
    const rows = me && choiceIds.length ? await q(`SELECT user_in FROM mench.links WHERE type = ${INCLUDE} AND user_out = $1 AND creator = $1 AND user_in = ANY($2::bigint[]) AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [me.id, choiceIds]) : [];
    const out = { chosen: {} };
    for (const [h, key, cs] of SETTINGS) {
      const mine = rows.map(r => N(r.user_in)).filter(x => cs.some(c => id(c[0]) === x)).pop();
      const c = cs.find(c => id(c[0]) === mine) || cs[0];
      out[key] = c[1]; out.chosen[h] = c[0];
    }
    return out;
  }
  // a member's choice for one setting: their earlier choice for it taken back, this one written, as them
  async function choose(site, me, { setting, choice } = {}) {
    if (!me) throw new Error('Sign in first');
    const s = SETTINGS.find(x => x[0].toLowerCase() === String(setting || '').toLowerCase()), c = s && s[2].find(x => x[0].toLowerCase() === String(choice || '').toLowerCase());
    if (!c) throw new Error('That is not one of the choices');
    const at = await born.idsOf(q, [s[0], ...s[2].map(x => x[0])]), id = h => N(at[h.toLowerCase()]) || 0;
    if (!id(c[0])) throw new Error('The calendar settings are being prepared. Try again in a minute');
    const client = await pool.connect(), run = async (t, a) => (await client.query(t, a)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const had = await run(`SELECT id, user_in FROM mench.links WHERE type = ${INCLUDE} AND user_out = $1 AND creator = $1 AND user_in = ANY($2::bigint[]) AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [me.id, s[2].map(x => id(x[0])).filter(Boolean)]);
      if (!(had.length === 1 && N(had[0].user_in) === id(c[0]))) {
        for (const l of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]);
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, me.id, INCLUDE, id(c[0]), me.id]);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    return { ok: true, settings: await settings(me) };
  }

  async function range(site, me, from, to, show, today, mark, only) {
    if (!me) return null;
    only = ONLY.includes(only) ? only : '';
    show = SHOWS.includes(show) ? show : 'all'; today = dayOf(today);
    if (!DAY.test(from || '') || !DAY.test(to || '') || from > to) throw new Error('A range is two dates, the first not after the second');
    if ((new Date(to) - new Date(from)) / 86400000 > 120) throw new Error('A calendar reads at most four months at a time');
    const todo = await born.idOf(q, 'todo'), own = only === 'tasks' ? await mineOpen('p.id', '$1') : '';
    const plain = await q(`SELECT l.id, l.post_in, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.posts p ON p.id = l.post_in JOIN mench.users u ON u.id = l.user_in
      WHERE ${DATED} AND left(l.value, 10) >= $4 AND left(l.value, 10) <= $5 AND ${BEARS()}${only === 'tasks' ? ' AND ' + taskOf('l.post_in', '$6') : ''}${own ? ' AND ' + own : ''}`,
      [me.id, MARKS(), LIMITS, from, to, ...(only === 'tasks' ? [todo || 0] : [])]);
    // each event's last day, read over all its dates and not only those in this range: that is what says whether it is over
    const lastOf = new Map((plain.length ? await q(`SELECT l.post_in, max(left(l.value, 10)) AS last FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = ANY($1::bigint[]) AND ${DATED} GROUP BY l.post_in`, [[...new Set(plain.map(r => N(r.post_in)))]]) : []).map(r => [N(r.post_in), r.last]));
    const overOf = r => (lastOf.get(N(r.post_in)) || '') < today;
    const keeps = r => mark || show === 'all' || !overOf(r) === (show === 'upcoming');
    const dated = [];
    for (const r of plain) { const d = dateOf(r.value); if (d && keeps(r)) dated.push({ ...r, ...d, over: overOf(r) }); }
    // the posts they wrote in the range, by the day they were written
    // (a post that was written is in the past by what it is: not shown among the upcoming)
    // (and none when only tasks are asked for: a post written on a day is not a task on that day)
    const wrote = (show === 'upcoming' && !mark) || only ? [] : await q(`SELECT p.id, c.time AS at FROM mench.posts p JOIN mench.chains c ON c.id = p.id WHERE p.creator = $1 AND c.time >= $2::date - 1 AND c.time < $3::date + 2 ORDER BY p.id DESC LIMIT 600`, [me.id, from, to]);
    const ids = [...new Set([...dated.map(r => N(r.post_in)), ...wrote.map(r => N(r.id))])];
    const cards = new Map((ids.length ? await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [ids])) : []).map(c => [N(c.id), c]));
    const tasky = new Set(todo && ids.length ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = $2 AND user_out IS NULL AND post_out IS NULL`, [ids, todo])).map(r => N(r.post_in)) : []);
    const postOf = id => { const c = cards.get(N(id)); return c ? { hashtag: c.hashtag, title: c.closed ? '' : (c.title || ''), closed: !!c.closed, task: tasky.has(N(id)) || undefined, mine: c.author && c.author.id === me.id } : null; };
    const items = [];
    for (const r of dated) { const post = postOf(r.post_in); if (post) items.push({ kind: 'date', date: r.date, time: r.time, field: { handle: r.handle, name: r.name || r.handle, cover: r.cover }, post, over: r.over }); }
    for (const r of wrote) { const post = postOf(r.id), at = new Date(r.at); if (post) items.push({ kind: 'posted', at: at.toISOString(), post, over: true }); }
    return { from, to, show, today, ...(only ? { only } : {}), counts: await counts(site, me, today, only), items, ...(mark ? { marked: true, settings: await settings(me) } : {}) };
  }
  return { range, counts, settings, choose, SETTINGS };
};
