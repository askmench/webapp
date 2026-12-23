// App 3895642 on mench.com: Who to Follow (@WhoToFollow).
// The sources a member does not follow yet, best first.
'use strict';
const pub = require('../publish');

module.exports = ({ T, ai, followTypes, members, q, social }) => {
  // Who to follow. The AI apps come first, in the ledger's order, since following one is how a member connects it. After
  // them, people: active members rated by how many follow them and how much they write, and, for a member, by how close
  // they are to that member: followed by the people the member follows, and written by the authors of the posts the member
  // liked, saved, replied to or walked through. Never the reader, never someone they follow already.
  //   the list at the foot of the menu: ten, drawn by lot each time it is asked for, the better rated the more likely,
  //     so a member almost never sees the same people twice; whoever was shown twice and not followed gives way to the rest
  //   the page: the same people by rating, best first, fifty at a time as the reader scrolls, 250 at the most
  async function tofollow(site, me, at) {
    const mine = me ? me.id : 0, IMP = social.TYPE.listedUser, POOL = 600, PAGE = 50, MOST = 250;
    const followed = new Set(mine ? (await q(`SELECT user_in FROM mench.links WHERE type = $1 AND user_out = $2 AND post_in IS NULL AND post_out IS NULL`, [social.TYPE.follow, mine])).map(r => Number(r.user_in)) : []);
    // followers are counted as a profile counts them: every kind of follow link that points at the user
    const FOLLOWERS = `(SELECT coalesce(sum((u.stats->>t::text)::bigint), 0) FROM unnest($3::bigint[]) t)`, kinds = await followTypes(false);
    if (!tofollowMemo.rows || Date.now() - tofollowMemo.at > 300000) tofollowMemo = { at: Date.now(), rows: await q(`SELECT u.id, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
        ${FOLLOWERS} AS followers, (SELECT count(*) FROM mench.posts p WHERE p.creator = u.id) AS posts FROM mench.users u
      WHERE EXISTS (SELECT 1 FROM mench.links a WHERE a.type = $1 AND a.user_in = ANY($2::bigint[]) AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL)
      ORDER BY 6 DESC, 7 DESC, u.id LIMIT ${POOL}`, [pub.INCLUDE, await members(), kinds]) };
    const pool = tofollowMemo.rows, near = mine ? await closeTo(mine) : new Map();
    // people someone is close to who are not among the best known are read in as well, so closeness can bring them up
    const known = new Set(pool.map(r => Number(r.id))), extra = [...near.keys()].filter(id => !known.has(id)).slice(0, 300);
    const more = extra.length ? await q(`SELECT u.id, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about, ${FOLLOWERS.replace('$3', '$4')} AS followers, 0 AS posts FROM mench.users u
      WHERE u.id = ANY($1) AND EXISTS (SELECT 1 FROM mench.links a WHERE a.type = $2 AND a.user_in = ANY($3::bigint[]) AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL)`, [extra, pub.INCLUDE, await members(), kinds]) : [];
    // (an AI command is referenced in a post, beside an AI app: it is nobody to follow)
    const bots = (await ai.apps()).filter(a => !a.command && !a.beside && !followed.has(a.id)).map(a => ({ id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: String(a.about || '').split('\n')[0], ai: true, connectable: !!a.service }));
    const botIds = new Set((await ai.apps()).map(a => a.id));
    const people = [...pool, ...more].filter(r => Number(r.id) !== mine && !followed.has(Number(r.id)) && !botIds.has(Number(r.id)))
      .map((r, i) => ({ id: Number(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover || '', about: r.about || '', followers: Number(r.followers), rate: (i < pool.length ? 1 - i / (pool.length + 1) : 0.05) + (near.get(Number(r.id)) || 0) / 10 }));
    // a real photo as a profile picture counts heavily: an icon or an emoji in its place does not
    const photo = c => /^https:\/\/\S+$/.test(String(c || '').trim()) || /^@[A-Za-z0-9]{1,55}$/.test(String(c || '').trim());
    for (const x of people) if (photo(x.cover)) x.rate = x.rate * 3 + 1;
    const lean = ({ id, rate, round, lot, ...x }) => x;
    if (at !== undefined) {                                  // the page: best first, in pages
      const skip = Math.max(0, Math.min(MOST, Number(at) || 0)), all = [...bots, ...people.sort((a, b) => b.rate - a.rate || a.id - b.id)].slice(0, MOST);
      return { users: all.slice(skip, skip + PAGE).map(lean), more: skip + PAGE < all.length, total: all.length, signed: !!me };
    }
    // the list in the menu: by lot, the better rated the more likely (Efraimidis and Spirakis: the largest of u^(1/w))
    for (const x of people) x.lot = Math.pow(Math.random(), 1 / (0.08 + x.rate * x.rate));
    people.sort((a, b) => b.lot - a.lot);
    // The AI apps are pinned at the top, three of them in the ledger's order, until the member follows one: following an
    // AI app is how it is connected with their key, and once they have, the list is for people. (An AI app can always be
    // found by search, and following it asks for its key.)
    const pinned = ![...followed].some(id => botIds.has(id)), top = pinned ? bots.slice(0, 3) : [];
    const rest = people.slice(0, 60);
    // A member who was shown someone twice and did not follow is not interested: those give way to the ones not shown
    // yet. When everyone has had two showings the round starts again, so the list keeps moving until a follow.
    if (mine && rest.length) {
      const times = new Map((await q(`SELECT user_in, count(*) AS n FROM mench.links WHERE type = $1 AND user_out = $2 AND user_in = ANY($3) AND post_in IS NULL AND post_out IS NULL GROUP BY 1`, [IMP, mine, rest.map(x => x.id)])).map(r => [Number(r.user_in), Number(r.n)]));
      rest.forEach((x, i) => { x.round = (times.get(x.id) || 0) >= 2 ? 1 : 0; x.at = i; });
      rest.sort((a, b) => a.round - b.round || a.at - b.at);
    }
    return { users: [...top, ...rest].slice(0, mine ? 12 : 40).map(({ at: place, ...x }) => lean(x)), pinned: top.length, signed: !!me };
  }
  // Who a member is close to, each with a number: whom the people they follow follow, and who wrote what they liked, saved, walked through or replied to.
  // It is read from everything they ever wrote, moves slowly, and the foot of the menu asks for it on every page: kept ten minutes.
  const close = new Map();
  async function closeTo(me) {
    const had = close.get(me); if (had && Date.now() - had.at < 600000) return had.near;
    const near = new Map(), add = (rows, times) => { for (const r of rows) near.set(Number(r.id), (near.get(Number(r.id)) || 0) + Math.min(Number(r.n), 10) * times); };
    add(await q(`SELECT f2.user_in AS id, count(*) AS n FROM mench.links f1 JOIN mench.links f2 ON f2.user_out = f1.user_in AND f2.type = $1 AND f2.post_in IS NULL AND f2.post_out IS NULL
      WHERE f1.type = $1 AND f1.user_out = $2 AND f1.post_in IS NULL AND f1.post_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 400`, [social.TYPE.follow, me]), 3);
    add(await q(`SELECT p.creator AS id, count(*) AS n FROM (SELECT post_in FROM mench.links WHERE user_in = $1 AND type = ANY($2) AND post_in IS NOT NULL ORDER BY id DESC LIMIT 2000) l JOIN mench.posts p ON p.id = l.post_in
      GROUP BY 1 ORDER BY 2 DESC LIMIT 400`, [me, [T.agree, T.save, T.start, T.cont]]), 2);
    add(await q(`SELECT o.creator AS id, count(*) AS n FROM mench.posts p JOIN mench.links l ON l.post_in = p.id AND l.type = $2 AND l.post_out IS NOT NULL JOIN mench.posts o ON o.id = l.post_out
      WHERE p.creator = $1 GROUP BY 1 ORDER BY 2 DESC LIMIT 200`, [me, T.reply]), 2);
    if (close.size > 2000) close.clear(); close.set(me, { at: Date.now(), near }); return near;
  }
  let tofollowMemo = { at: 0, rows: null };                      // the members most followed, the same for every reader, read again every five minutes
  return { tofollow };
};
