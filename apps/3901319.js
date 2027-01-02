// App 3901319 on mench.com: First Steps (@FirstSteps).
// What a new member can do first, each ticked once Mench says it is done. What Mench is, in full: https://mench.com/about
'use strict';
const mench = require('../interactions'), born = require('../born'), spaces = require('../spaces'), { INCLUDE } = require('../ids');
const FEATURE = 'GenieGuestReplies';

// readable(me): the connections somebody reads what was brought in of (apps/3900164.js)
module.exports = ({ ai, api, q, social, trending, readable = async () => [] }) => {
  // First steps: what a new member has done so far, and what to offer for the rest.
  async function firstSteps(site, me) {
    const [n] = await q(`SELECT (SELECT count(*) FROM mench.active_links WHERE entity_type = $2 AND entity_out = $1 AND entity_in IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL) AS people,
      (SELECT count(*) FROM mench.active_links l WHERE ${social.FOLLOWS_IT('l')} AND l.entity_in = $1) AS tags,
      (SELECT count(*) FROM mench.active_intents WHERE entity_creator = $1) AS intents, (SELECT cover FROM mench.active_entities WHERE id = $1) AS cover`, [me.id, social.TYPE.follow]);
    const connected = (await ai.mine(me).catch(() => [])).length, apps = new Set((await ai.apps()).map(a => a.id));
    const followed = new Set((await mench.links(q, { entity_type: social.TYPE.follow, entity_out: me.id, entity_in: mench.SOME, alone: true }, 'entity_in')).map(r => Number(r.entity_in)));
    const sug = await api.tofollow(site, me, 0);
    const t = await trending(site, await social.hidden(me));
    const mineTags = new Set((await mench.links(q, { with: { p: 'intent_out' }, entity_in: me.id, if: social.FOLLOWS_IT('l') }, 'lower(p.hashtag) AS h')).map(r => r.h));
    return { done: { people: [...followed].filter(id => !apps.has(id)).length, tags: Number(n.tags), ai: connected, intents: Number(n.intents), photo: /^(https:\/\/|@)/.test(String(n.cover || '')) },
      people: sug.entities.filter(u => !u.ai).slice(0, 8), apps: (await ai.apps()).filter(a => a.service).slice(0, 8).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, following: followed.has(a.id) })),
      tags: t.tags.slice(0, 8).map(x => ({ ...x, on: mineTags.has(x.hashtag.toLowerCase()) })) };
  }
  /* What a host has done of what it takes to begin, where the home page shows what Genie does (@GenieHome). Read from Mench, so what was done elsewhere, or by somebody else of the company, counts:
       company   they run a space            connect   a booking system is connected, by them or for a space they open         genie   Genie is on for one of its homes
       ai        an AI model answers them    answers   it writes an answer to each guest by itself (@GenieGuestReplies)
     `systems`: where the booking systems stand among the connectors. `included`: the AI model that answers them is the one that is in what Genie costs (apps/5733853.included.js),
     or will be once Genie is on for a home of theirs: then there is none to connect */
  async function hostSteps(me) {
    const at = await born.idsOf(q, ['PMSApps', 'GenieActivated']), [how, conns, by, [list]] = await Promise.all([spaces.of(me), readable(me), ai.featureBy(me, FEATURE, true).catch(() => null), at.pmsapps ? mench.entities(q, { id: at.pmsapps }, 'handle') : []]), of = conns.flatMap(c => [c.id, ...(c.kin || [])]);
    const has = async (list, rule) => !!(of.length && list) && (await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true, if: rule, given: { of } }, '1', '', 1)).length > 0;
    const [connect, genie] = await Promise.all([has(at.pmsapps, `EXISTS (SELECT 1 FROM mench.active_links c WHERE c.entity_in = l.entity_out AND c.entity_out = ANY(:of::bigint[]) AND c.entity_type = ${INCLUDE} AND c.intent_in IS NULL AND c.intent_out IS NULL)`),
      has(at.genieactivated, `EXISTS (SELECT 1 FROM mench.active_links h WHERE h.entity_out = l.entity_out AND h.entity_in = ANY(:of::bigint[]) AND h.entity_type = ${INCLUDE} AND h.intent_in IS NULL AND h.intent_out IS NULL)`)]);
    return { ok: true, host: true, done: { company: how.runs.size > 0, connect, genie, ai: !!by, answers: !!(by && by.on) }, included: (by ? by.included : await ai.included.given(me).catch(() => false)) || undefined, systems: list ? list.handle : '' };
  }
  return { firstSteps, hostSteps };
};
