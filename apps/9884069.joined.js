// App 9884069 on mench.com: Goals (@Goals). Goals for everyone: who joined one that somebody shares, how far they are, and the skills that moved it most.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A goal somebody shares is a pattern (apps/9884069.js). Whoever joins it, for themselves or for a space they run, has a goal of their own with its words and its key results, and that goal says where it came from as a new version of an intent does: a Choose
   link to the pattern (apps/7775451.js). Nobody is told whose goals they are. What is told is counted of all of them together:

     joined, reached   how many joined it, and how many of those reached it
     far               how far they are on average, from 0 to 1
     skills            the skills, open to everybody, that those who joined go by: how many of them do, and how far those are on average. The ones first with which they are further than without. Until two of them go by the same one, those the pattern
                       leads to itself stand there */
const mench = require('../interactions'), spaces = require('../spaces'), { made } = require('../memory');
const { CHOOSE, LISTED_INTENT: LISTED, NEXT, INCLUDES_ANY: ONLY } = require('../ids'), { LEADS } = require('../listorder');
const N = Number, MOST = require('../numbers')({ skills: 'SkillsNamedOfAGoal', read: 'GoalsCountedOfAPattern' });

const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
/** The skills that moved a goal most. Pure @param {{ far: number, skills: number[] }[]} goals those who joined it, each with how far it is and the skills it goes by @param {number} [most] @returns {{ id: number, n: number, far: number }[]} */
function moved(goals, most = MOST.skills) {
  const all = [...new Set(goals.flatMap(g => g.skills))].map(id => { const by = goals.filter(g => g.skills.includes(id)), not = goals.filter(g => !g.skills.includes(id)); return { id, n: by.length, far: mean(by.map(g => g.far)), more: mean(by.map(g => g.far)) - (not.length ? mean(not.map(g => g.far)) : 0) }; });
  return all.filter(s => s.n > 1 && s.more > 0).sort((a, b) => b.more - a.more || b.n - a.n || a.id - b.id).slice(0, most).map(({ more, ...s }) => s);
}

/* q               the database
   known()         the entities of Goals: { goals, results, stands, todo }
   targets(ids,k)  the number each of these key results is to reach;  numberOf, farOf: what somebody said, and how far that is
   states(ids)     how these tasks stand (apps/3897375.js)
   goes(who)       the skills, open to everybody, that a person or a space goes by: its own and those it took on: Map(who → [intent]) */
module.exports = ({ q, known, targets, numberOf, farOf, states, goes = async () => new Map() }) => {
  /** Of these patterns, by everybody together: Map(pattern → { joined, reached, far, skills: [{ id, n, far }] }) @param {number[]} patterns */
  const of = patterns => { const ids = [...new Set(patterns.map(N))].sort((a, b) => a - b); return !ids.length ? Promise.resolve(new Map()) : made('who joined the goals ' + ids.join(), async () => {
    const k = await known(), out = new Map(), came = k ? await mench.links(q, { with: { p: 'intent_in' }, entity_type: CHOOSE, intent_out: ids, intent_in: mench.SOME, entity_in: mench.SOME, num: { over: 0 } }, 'DISTINCT l.intent_out AS pattern, p.id, p.entity_creator AS by', 'p.id DESC', MOST.read) : []; if (!came.length) return out;
    const goals = [...new Set(came.map(r => N(r.id)))], leads = await mench.links(q, { entity_type: NEXT, intent_in: goals, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', LEADS('l')), steps = [...new Set(leads.map(l => N(l.intent_out)))], p = await spaces.now();
    const [aims, said, how, kept] = await Promise.all([targets(steps, k), steps.length ? mench.links(q, { entity_type: LISTED, entity_out: k.stands, intent_in: steps, intent_out: goals }, 'l.intent_in, l.intent_out, l.value', 'l.id') : [], states(goals), mench.links(q, { entity_type: ONLY, intent_in: goals, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id')]);
    const now = new Map(said.map(l => [N(l.intent_out) + ':' + N(l.intent_in), numberOf(l.value)])), whose = new Map(came.map(r => [N(r.id), N(r.by)])); for (const l of kept) if (p.byId.has(N(l.entity_in))) whose.set(N(l.intent_in), N(l.entity_in));
    const far = id => { const s = how.get(id) || {}; if (s.state === 'Finished') return 1; const its = leads.filter(l => N(l.intent_in) === id && aims.has(N(l.intent_out))).map(l => farOf(aims.get(N(l.intent_out)), now.get(id + ':' + N(l.intent_out)) ?? null)); return mean(its); }, left = id => (how.get(id) || {}).state === 'Cancelled';
    const by = await goes([...new Set(goals.filter(id => !left(id)).map(id => whose.get(id)))]);
    for (const pattern of ids) { const its = [...new Set(came.filter(r => N(r.pattern) === pattern).map(r => N(r.id)))].filter(id => !left(id)).map(id => ({ far: far(id), done: (how.get(id) || {}).state === 'Finished', skills: by.get(whose.get(id)) || [] })); if (its.length) out.set(pattern, { joined: its.length, reached: its.filter(g => g.done || g.far >= 1).length, far: mean(its.map(g => g.far)), skills: moved(its) }); }
    return out;
  }, { of: ids, behind: true, lasts: 600000 }); };
  return { of };
};
Object.assign(module.exports, { moved });
