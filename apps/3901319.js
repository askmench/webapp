// App 3901319 on mench.com: First Steps (@FirstSteps).
// What a new member can do first, each ticked once the ledger says it is done.
'use strict';

module.exports = ({ ai, api, q, social, trending }) => {
  // First steps: what a new member has done so far, and what to offer for the rest.
  async function firstSteps(site, me) {
    const [n] = await q(`SELECT (SELECT count(*) FROM mench.links WHERE type = $2 AND entity_out = $1 AND entity_in IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL) AS people,
      (SELECT count(*) FROM mench.links WHERE type = $2 AND entity_in = $1 AND intent_out IS NOT NULL AND entity_out IS NULL AND intent_in IS NULL) AS tags,
      (SELECT count(*) FROM mench.intents WHERE creator = $1) AS intents, (SELECT cover FROM mench.entities WHERE id = $1) AS cover`, [me.id, social.TYPE.follow]);
    const connected = (await ai.mine(me).catch(() => [])).length, apps = new Set((await ai.apps()).map(a => a.id));
    const followed = new Set((await q(`SELECT entity_in FROM mench.links WHERE type = $1 AND entity_out = $2 AND entity_in IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [social.TYPE.follow, me.id])).map(r => Number(r.entity_in)));
    const sug = await api.tofollow(site, me, 0);
    const t = await trending(site, await social.hidden(me));
    const mineTags = new Set((await q(`SELECT lower(p.hashtag) AS h FROM mench.links l JOIN mench.intents p ON p.id = l.intent_out WHERE l.type = $1 AND l.entity_in = $2 AND l.entity_out IS NULL AND l.intent_in IS NULL`, [social.TYPE.follow, me.id])).map(r => r.h));
    return { done: { people: [...followed].filter(id => !apps.has(id)).length, tags: Number(n.tags), ai: connected, intents: Number(n.intents), photo: /^(https:\/\/|@)/.test(String(n.cover || '')) },
      people: sug.entities.filter(u => !u.ai).slice(0, 8), apps: (await ai.apps()).filter(a => a.service).slice(0, 8).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, following: followed.has(a.id) })),
      tags: t.tags.slice(0, 8).map(x => ({ ...x, on: mineTags.has(x.hashtag.toLowerCase()) })) };
  }
  return { firstSteps };
};
