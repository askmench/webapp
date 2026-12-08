// The calendar (@calendar, /calendar): every date on the ledger that bears on a member, as one browser of dates
// (Shervin, 7 December). Nothing is written to make it; it reads what is there:
//   a date on a link            the value of any link from a post the member wrote, or that names them, or a task they are
//                               on, when that value is a date (YYYY-MM-DD, with a time if it has one): a task's due date,
//                               when it may start, any date a form asked for. The label is the user the link is to.
//   a post they wrote           the day it was written, as a lighter mark
// Sealed values are opened for whoever may open their post. Later, one calendar for a group (@AtlasCamp and its
// members) reads the same way from the group's posts; today each member sees their own.
module.exports = ({ q, LIMITS, OPEN, GRANTED, CARD, present, openSealed, seal, born }) => {
  const MARKS = [31835, 27984, 43513, 3453361];          // Mention, ;@, :@, _@: the ways a post names a member
  const DAY = /^\d{4}-\d{2}-\d{2}$/, N = Number;
  const isOpen = at => OPEN.replace('$L', at);
  const dateOf = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || '').trim()); return m ? { date: m[1], time: m[2] || '' } : null; };

  async function range(site, me, from, to) {
    if (!me) return null;
    if (!DAY.test(from || '') || !DAY.test(to || '') || from > to) throw new Error('A range is two dates, the first not after the second');
    if ((new Date(to) - new Date(from)) / 86400000 > 120) throw new Error('A calendar reads at most four months at a time');
    const todo = await born.idOf(q, 'todo');
    // the posts that bear on the member: theirs, and those that name them and that they may open
    const mine = `WITH mine AS (
        SELECT p.id FROM mench.posts p WHERE p.creator = $1
        UNION SELECT l.post_in FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
          WHERE l.user_in = $1 AND l.type = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL AND ((${isOpen('$3')}) OR ${GRANTED('p', '$1')}))`;
    const plain = await q(`${mine}
      SELECT l.id, l.post_in, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mine ON mine.id = l.post_in JOIN mench.users u ON u.id = l.user_in
      WHERE l.user_out IS NULL AND l.post_out IS NULL AND l.value >= $4 AND l.value < $5 AND l.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'`, [me.id, MARKS, LIMITS, from, to + '~']);
    // sealed values cannot be read by range: every sealed value on those posts, opened, then kept if it is a date inside it
    const sealed = await q(`${mine}
      SELECT l.id, l.post_in, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover, p.creator FROM mench.links l JOIN mine ON mine.id = l.post_in JOIN mench.posts p ON p.id = l.post_in JOIN mench.users u ON u.id = l.user_in
      WHERE l.user_out IS NULL AND l.post_out IS NULL AND l.value ~ $4 LIMIT 3000`, [me.id, MARKS, LIMITS, seal.SEALED_SQL]);
    const dated = [];
    for (const r of plain) { const d = dateOf(r.value); if (d) dated.push({ ...r, ...d }); }
    for (const r of sealed) {
      if (!seal.isSealed(r.value)) continue;
      const v = await openSealed(r.creator, 'link', r.value), d = dateOf(v);
      if (d && d.date >= from && d.date <= to) dated.push({ ...r, ...d });
    }
    // the posts they wrote in the range, by the day they were written
    const wrote = await q(`SELECT p.id, c.time AS at FROM mench.posts p JOIN mench.chains c ON c.id = p.id WHERE p.creator = $1 AND c.time >= $2::date - 1 AND c.time < $3::date + 2 ORDER BY p.id DESC LIMIT 600`, [me.id, from, to]);
    const ids = [...new Set([...dated.map(r => N(r.post_in)), ...wrote.map(r => N(r.id))])];
    const cards = new Map((ids.length ? await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [ids])) : []).map(c => [N(c.id), c]));
    const tasky = new Set(todo && ids.length ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = $2 AND user_out IS NULL AND post_out IS NULL`, [ids, todo])).map(r => N(r.post_in)) : []);
    const postOf = id => { const c = cards.get(N(id)); return c ? { hashtag: c.hashtag, title: c.closed ? '' : (c.title || ''), closed: !!c.closed, task: tasky.has(N(id)) || undefined, mine: c.author && c.author.id === me.id } : null; };
    const items = [];
    for (const r of dated) { const post = postOf(r.post_in); if (post) items.push({ kind: 'date', date: r.date, time: r.time, field: { handle: r.handle, name: r.name || r.handle, cover: r.cover }, post }); }
    for (const r of wrote) { const post = postOf(r.id), at = new Date(r.at); if (post) items.push({ kind: 'posted', at: at.toISOString(), post }); }
    return { from, to, items };
  }
  return { range };
};
