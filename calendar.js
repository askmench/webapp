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
module.exports = ({ q, LIMITS, OPEN, GRANTED, CARD, present, born }) => {
  const MARKS = [31835, 27984, 43513, 3453361];          // Mention, ;@, :@, _@: the ways a post names a member
  const DAY = /^\d{4}-\d{2}-\d{2}$/, N = Number;
  const isOpen = at => OPEN.replace('$L', at);
  const dateOf = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || '').trim()); return m ? { date: m[1], time: m[2] || '' } : null; };

  const SHOWS = ['upcoming', 'past', 'all'], dayOf = d => DAY.test(d || '') ? d : new Date().toISOString().slice(0, 10);      // the member's own day, as their page says it
  // the posts that bear on the member: theirs, and those that name them and that they may open
  const MINE = `WITH mine AS (
        SELECT p.id FROM mench.posts p WHERE p.creator = $1
        UNION SELECT l.post_in FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
          WHERE l.user_in = $1 AND l.type = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL AND ((${isOpen('$3')}) OR ${GRANTED('p', '$1')}))`;
  const DATED = `l.user_out IS NULL AND l.post_out IS NULL AND l.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'`;
  // How many events the member has: all of them, those not yet over on their day, and those that are
  async function counts(site, me, today) {
    if (!me) return { all: 0, upcoming: 0, past: 0 };
    // read from the dated links, which are few, and only then asked whether each post bears on the member: the other way
    // round every post of a member who wrote tens of thousands is looked at
    const [c] = await q(`WITH d AS (SELECT l.post_in AS id, max(left(l.value, 10)) AS last FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in IS NOT NULL AND ${DATED} GROUP BY l.post_in)
      SELECT count(*)::int AS all, count(*) FILTER (WHERE d.last >= $4)::int AS upcoming FROM d JOIN mench.posts p ON p.id = d.id
      WHERE p.creator = $1 OR (EXISTS (SELECT 1 FROM mench.links m WHERE m.post_in = p.id AND m.user_in = $1 AND m.type = ANY($2::bigint[]) AND m.user_out IS NULL AND m.post_out IS NULL) AND ((${isOpen('$3')}) OR ${GRANTED('p', '$1')}))`, [me.id, MARKS, LIMITS, dayOf(today)]);
    return { all: c.all, upcoming: c.upcoming, past: c.all - c.upcoming };
  }

  async function range(site, me, from, to, show, today) {
    if (!me) return null;
    show = SHOWS.includes(show) ? show : 'all'; today = dayOf(today);
    if (!DAY.test(from || '') || !DAY.test(to || '') || from > to) throw new Error('A range is two dates, the first not after the second');
    if ((new Date(to) - new Date(from)) / 86400000 > 120) throw new Error('A calendar reads at most four months at a time');
    const todo = await born.idOf(q, 'todo');
    const mine = MINE;
    const plain = await q(`${mine}
      SELECT l.id, l.post_in, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mine ON mine.id = l.post_in JOIN mench.users u ON u.id = l.user_in
      WHERE l.user_out IS NULL AND l.post_out IS NULL AND l.value >= $4 AND l.value < $5 AND l.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'`, [me.id, MARKS, LIMITS, from, to + '~']);
    // each event's last day, read over all its dates and not only those in this range: that is what says whether it is over
    const lastOf = new Map((plain.length ? await q(`SELECT l.post_in, max(left(l.value, 10)) AS last FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = ANY($1::bigint[]) AND ${DATED} GROUP BY l.post_in`, [[...new Set(plain.map(r => N(r.post_in)))]]) : []).map(r => [N(r.post_in), r.last]));
    const keeps = r => show === 'all' || ((lastOf.get(N(r.post_in)) || '') >= today) === (show === 'upcoming');
    const dated = [];
    for (const r of plain) { const d = dateOf(r.value); if (d && keeps(r)) dated.push({ ...r, ...d }); }
    // the posts they wrote in the range, by the day they were written
    // (a post that was written is in the past by what it is: not shown among the upcoming)
    const wrote = show === 'upcoming' ? [] : await q(`SELECT p.id, c.time AS at FROM mench.posts p JOIN mench.chains c ON c.id = p.id WHERE p.creator = $1 AND c.time >= $2::date - 1 AND c.time < $3::date + 2 ORDER BY p.id DESC LIMIT 600`, [me.id, from, to]);
    const ids = [...new Set([...dated.map(r => N(r.post_in)), ...wrote.map(r => N(r.id))])];
    const cards = new Map((ids.length ? await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [ids])) : []).map(c => [N(c.id), c]));
    const tasky = new Set(todo && ids.length ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = $2 AND user_out IS NULL AND post_out IS NULL`, [ids, todo])).map(r => N(r.post_in)) : []);
    const postOf = id => { const c = cards.get(N(id)); return c ? { hashtag: c.hashtag, title: c.closed ? '' : (c.title || ''), closed: !!c.closed, task: tasky.has(N(id)) || undefined, mine: c.author && c.author.id === me.id } : null; };
    const items = [];
    for (const r of dated) { const post = postOf(r.post_in); if (post) items.push({ kind: 'date', date: r.date, time: r.time, field: { handle: r.handle, name: r.name || r.handle, cover: r.cover }, post }); }
    for (const r of wrote) { const post = postOf(r.id), at = new Date(r.at); if (post) items.push({ kind: 'posted', at: at.toISOString(), post }); }
    return { from, to, show, today, counts: await counts(site, me, today), items };
  }
  return { range, counts };
};
