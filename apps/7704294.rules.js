// App 7704294 on mench.com, Genie AI: the rules that beat every skill.
// What Mench is, in full: https://mench.com/about
/* What Genie never does, whatever a skill or a fact says. A rule is an intent that references @GenieRules on a line of its own: its first line is the rule, as Genie is told it, and what stands below says
   more of it, for whoever reads it. The site's own and an administrator's, open to everyone, hold in every space. One that is kept to a space holds there alone, where whoever runs the space wrote it.

   Every reading is told them all (#KeepTheRulesThatBeatEverySkill), and so is the assistant of a phone number. Where what a guest asks comes under one, the reading leads to that rule and a person answers:
   nothing goes by itself (apps/7704294.js, sends). */
'use strict';
const mench = require('../interactions'), { made } = require('../memory'), limits = require('../limits');
const { MENTION } = require('../ids'), { parse } = require('./7704290'), { byThen } = require('../rights');
const skill = require('../skills').reads({ KeepTheRulesThatBeatEverySkill: { lists: { rules: 'number, says' } } });      // what a model is told, as Mench has it
const N = Number, BORN = 'GenieRules';

// the rules as a model is told them, numbered in their order; '' where there are none
const told = rules => (rules.length ? skill('KeepTheRulesThatBeatEverySkill', { rules: rules.map((r, i) => ({ number: i + 1, says: r.says })) }) : '');

module.exports = ({ q, pub, born, byWhom, past = async () => new Map() }) => {      // past(): which intents hold no more today (apps/7723776.until.js)
  // the entity a rule references, and those a skill does: a skill that only speaks of the rules, as the one that says how they are told, is none
  const at = () => made('the entity of the rules of Genie', async () => { const x = await born.idsOf(q, [BORN, 'Skill', 'Skills']); return { rules: N(x[BORN.toLowerCase()]) || 0, skills: [N(x.skill), N(x.skills)].filter(Boolean) }; });
  const refs = async more => { const K = await at(); if (!K.rules) return []; const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: K.rules, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''`, ...more }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator', 'p.id');
    const told = new Set(rows.length && K.skills.length ? (await mench.links(q, { intent_in: rows.map(r => N(r.id)), entity_in: K.skills, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in')).map(l => N(l.intent_in)) : []); return rows.filter(r => !told.has(N(r.id))); };
  const words = async rows => { const names = await pub.lookup(q, rows.map(r => r.body), []); return rows.map(r => ({ id: N(r.id), tag: r.hashtag, says: parse(pub.named(r.body, names)).name })).filter(r => r.says); };
  // the rules that hold in a space (null: those of every space alone), in the order they were written: [{ id, tag, says, own: it is this space's }]
  async function of(p = null) {
    const over = await past(), rows = [...new Map((await refs()).map(r => [N(r.id), r])).values()].filter(r => !over.has(N(r.id))); if (!rows.length) return [];
    const { kept, not } = await limits.whom(q, rows.map(r => N(r.id))), all = new Set((await byWhom()).map(N)), then = p ? await byThen('MayTeachGenie', p.id) : () => false;
    const own = r => !!p && kept.has(N(r.id)) && kept.get(N(r.id)).every(id => id === N(p.id)) && (p.runners.has(N(r.creator)) || then(r.creator, r.version)), holds = r => (kept.has(N(r.id)) ? own(r) : all.has(N(r.creator))) && !(p && (not.get(N(r.id)) || []).includes(N(p.id)));
    const mine = rows.filter(holds), its = new Set(mine.filter(own).map(r => N(r.id)));
    return (await words(mine)).map(r => (its.has(r.id) ? { ...r, own: true } : r));
  }
  // which of these intents are rules, whoever wrote them: Map(id → { tag, says })
  const among = async ids => new Map((ids.length ? await words(await refs({ intent_in: ids })) : []).map(r => [r.id, { tag: r.tag, says: r.says }]));
  return { of, among };
};
Object.assign(module.exports, { BORN, told });
