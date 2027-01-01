// App 7704290 on mench.com: Skills (@Skill). What somebody took on of what others share: a skill or a rule, for themselves or for a project they run.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is copied. It is a yes on @ApprovedSkills, as whoever runs a project says it to a skill somebody suggests (apps/7704290.js, answered): of the person or the project, with the version they read as its number. From then on it guides AI as their
   own does: an AI model they ask, and whoever asks one in that project, is told it (apps/7723776.context.js, apps/10430366.js), and it stands on their page among what guides AI there (apps/7723776.guides.js).

   What its writer makes of it later counts at once where that is whoever runs Mench, or somebody who runs that project. Of anybody else it waits: a stranger who changes what others took on leads nobody by it until they read it once more and say
   yes again. */
const mench = require('../interactions'), { made } = require('../memory'), spaces = require('../spaces'), { byThen } = require('../rights'), { LISTED_INTENT: LISTED } = require('../ids'), { MENTION } = require('../ids'), N = Number, LIST = 'ApprovedSkills', SKILLS = ['Skill', 'Skills'];

/** Whether a yes still stands: to the words that were read, or to what those write who may change them for everybody there. Pure @param {{ who: number, seen: number, version: number, creator: number }} x @param {(who: number) => Set<number>} runs who runs a project, or a person themselves @param {Set<number>} ours whoever runs Mench */
const holds = (x, runs, ours) => x.seen === x.version || ours.has(x.creator) || runs(x.who).has(x.creator);

/* q, born   the database, an entity by the handle it was born with;  ours()   whoever runs Mench, and the site itself: [ids] */
module.exports = ({ q, born, ours = async () => [] }) => {
  /** What these took on, as they said it themselves, or whoever ran the project that day, the newest last: [{ id: the intent, who, by, seen: the version they read, version, creator, link, skill: it is a skill (and no rule alone), stands }] @param {number[]} who people and projects */
  const of = async who => { const ids = [...new Set(who.map(N))].filter(Boolean).sort((a, b) => a - b); return !ids.length ? [] : made('what was taken on by ' + ids.join(), async () => {
    const at = await born.idsOf(q, [LIST, ...SKILLS]), list = N(at[LIST.toLowerCase()]) || 0, skills = SKILLS.map(h => N(at[h.toLowerCase()]) || 0); if (!list) return []; const p = await spaces.now(), by = new Set((await ours()).map(N)), runs = id => (p.byId.has(id) ? new Set(spaces.runners(p, id)) : new Set([id])), ran = new Map(await Promise.all(ids.filter(id => p.byId.has(id)).map(async id => [id, await spaces.ran(id)]))), then = new Map(await Promise.all([...ran.keys()].map(async id => [id, await byThen('MayApproveSkills', id)])));
    return (await mench.links(q, { with: { p: 'intent_in' }, entity_type: LISTED, entity_out: list, entity_in: ids }, 'l.id AS link, l.entity_in AS who, l.num AS seen, l.entity_creator AS by, p.id, p.version, p.entity_creator AS creator, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_type = ' + MENTION + ' AND k.entity_in IN (' + skills.join() + ') AND k.entity_out IS NULL AND k.intent_out IS NULL) AS skill', 'l.id')).map(r => { const x = { id: N(r.id), who: N(r.who), by: N(r.by), seen: N(r.seen), version: N(r.version), creator: N(r.creator), link: N(r.link), skill: !!r.skill }; return { ...x, stands: holds(x, runs, by) }; }).filter(x => (ran.has(x.who) ? ran.get(x.who)(x.by, x.link) || then.get(x.who)(x.by, x.link) : x.by === x.who));
  }, { of: rows => [...ids, ...rows.map(r => r.id)] }); };
  return { of };
};
Object.assign(module.exports, { LIST, holds });
