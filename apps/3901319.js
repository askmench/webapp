// App 3901319 on mench.com: First Steps (@FirstSteps).
// What a new member can do first, each ticked once the ledger says it is done.
'use strict';

module.exports = ({ ai, api, q, social, trending }) => {
  // First steps (Shervin, 8 December): what a new member has done so far, and what to offer for the rest.
  async function firstSteps(site, me) {
    const [n] = await q(`SELECT (SELECT count(*) FROM mench.links WHERE type = $2 AND user_out = $1 AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL) AS people,
      (SELECT count(*) FROM mench.links WHERE type = $2 AND user_in = $1 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL) AS tags,
      (SELECT count(*) FROM mench.posts WHERE creator = $1) AS posts, (SELECT cover FROM mench.users WHERE id = $1) AS cover`, [me.id, social.TYPE.follow]);
    const connected = (await ai.mine(me).catch(() => [])).length, apps = new Set((await ai.apps()).map(a => a.id));
    const followed = new Set((await q(`SELECT user_in FROM mench.links WHERE type = $1 AND user_out = $2 AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [social.TYPE.follow, me.id])).map(r => Number(r.user_in)));
    const sug = await api.tofollow(site, me, 0);
    const t = await trending(site, await social.hidden(me));
    const mineTags = new Set((await q(`SELECT lower(p.hashtag) AS h FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $1 AND l.user_in = $2 AND l.user_out IS NULL AND l.post_in IS NULL`, [social.TYPE.follow, me.id])).map(r => r.h));
    return { done: { people: [...followed].filter(id => !apps.has(id)).length, tags: Number(n.tags), ai: connected, posts: Number(n.posts), photo: /^(https:\/\/|@)/.test(String(n.cover || '')) },
      people: sug.users.filter(u => !u.ai).slice(0, 8), apps: (await ai.apps()).filter(a => a.service).slice(0, 8).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, following: followed.has(a.id) })),
      tags: t.tags.slice(0, 8).map(x => ({ ...x, on: mineTags.has(x.hashtag.toLowerCase()) })) };
  }
  return { firstSteps };
};
