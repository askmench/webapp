// App 3541686 on mench.com: Messages (@Messages). People and agents in one conversation: which of the agents there speaks.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An agent is in a conversation as a person is: what is written there is limited to it too (;@Agent beside ;@Person). With one person alone it answers everything, as ever. Where there are more of them, people or agents, one answers

     named      where its name stands in the message. Several that are named answer side by side
     answered   where the message answers something it said there, or asks on right after it answered the same person
     work       where its own work comes up: the message shares words with what it is for and with what its goals, rules and skills say (fits), more than with any other agent's there. The best one alone, and none where the message names a person
                or answers one: then it is for them

   A fixed rule decides it, with no AI model and at no cost. Whoever writes is told who will answer before they send, and can say no. Who is asked is written in the message, on a line of its own (@Agent), so that anybody there reads it, and an agent no
   message names is asked nothing (inRoom, apps/7694826.js). Each message answers the one before it (+#), so an agent is told what was said there before, as in any conversation. */
const mench = require('../interactions'), { made } = require('../memory'), { keysOf } = require('./7697939'), { SAID } = require('./3895805.tally'), { ANSWERS } = require('../readers');
const N = Number, MOST = require('../numbers')({ goesOn: 'HoursATalkGoesOn', fit: 'FitBeforeAnAgentSpeaks' });

/** How much a message has to do with the work of each of these agents, by the words they share: a number for each, 100 for one word that no other agent has. A word counts the less the more of all agents have it ("cleaning" says more than "home"),
 *  and twice where it stands in what the agent is called or is for. Pure
 *  @param {string} text @param {{ id: number, name: string, about: string, work: string }[]} agents those of the conversation @param {{ name: string, about: string }[]} all every agent its writer may ask */
function fits(text, agents, all = agents) {
  const want = [...keysOf(text)], every = all.map(a => keysOf(a.name + ' ' + a.about)), most = Math.log(1 + every.length) || 1, rare = w => Math.log(1 + every.length / Math.max(1, every.filter(k => k.has(w)).length)) / most;
  return new Map(agents.map(a => { const is = keysOf(a.name + ' ' + a.about), does = keysOf(a.work); return [a.id, Math.round(want.reduce((t, w) => t + (is.has(w) ? 2 * rare(w) : does.has(w) ? rare(w) : 0), 0) * 100)]; }));
}
/** Which agents answer a message. Pure
 *  @param {{ id: number, handle: string, name: string, about: string, work: string }[]} agents those of the conversation whom its writer may ask
 *  @param {{ words: string, people?: string[], answered?: number, goesOn?: number, all?: { name: string, about: string }[] }} m what is written. `all`: every agent its writer may ask; `people`: the handles of whoever else is there; `answered`: the agent whose word it answers, -1 where it answers a person; `goesOn`: the agent that said the last word there, to this writer
 *  @returns {{ id: number, handle: string, name: string, why: 'named' | 'answered' | 'work' }[]} */
function speaking(agents, { words, people = [], answered = 0, goesOn = 0, all = agents }, least = MOST.fit) {
  const text = String(words || ''), has = h => new RegExp('(?<![A-Za-z0-9_@])@' + h + '(?![A-Za-z0-9_])', 'i').test(text), as = (a, why) => ({ id: a.id, handle: a.handle, name: a.name, why });
  const named = agents.filter(a => has(a.handle)); if (named.length) return named.map(a => as(a, 'named')); if (answered) return agents.filter(a => a.id === answered).map(a => as(a, 'answered')); if (people.some(has)) return [];
  const fit = [...fits(text, agents, all)].sort((a, b) => b[1] - a[1]), best = fit.length && fit[0][1] >= least && (fit.length < 2 || fit[0][1] > fit[1][1]) ? agents.find(a => a.id === fit[0][0]) : null; if (best) return [as(best, 'work')];
  const last = agents.find(a => a.id === goesOn); return last && /[?\uff1f\u061f]\s*$/.test(text) ? [as(last, 'answered')] : [];
}

/* q                 the database
   areAgents(ids)    which of these entities are agents, whoever may ask them: Set (apps/7694826.js, among)
   usable(me)        the agents a member may ask: [{ id, handle, name, about }] (apps/7694826.js)
   work(me, agent)   what its goals, rules and skills say, each by its title and when it applies: [words] (apps/7723776.guides.js)
   sql(me)           the messages of a member's chats, as SQL (messageSql, apps/3541686.chats.js) */
module.exports = ({ q, areAgents, usable, work, sql }) => {
  // every agent this member may ask, and those of them that are among these entities, each with the words of what it does
  async function among(me, ids) { const all = (await usable(me)).map(a => ({ id: N(a.id), handle: a.handle, name: a.name || a.handle, about: a.about || '' })); return { all, there: await Promise.all(all.filter(a => ids.includes(a.id)).map(async a => ({ ...a, work: await made('what ' + a.id + ' does, as ' + me.id + ' reads it', async () => (await work(me, a)).filter(Boolean).join('\n'), { of: [a.id] }) }))) }; }
  // the agent an answer was written as, and whom it answers: { agent, to }
  async function wroteIt(id) {
    const [[a], [o]] = await Promise.all([mench.links(q, { intent_in: id, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: SAID.is('l.value', 'agent') }, 'l.entity_in', 'l.id', 1), mench.links(q, { with: { p: 'intent_out' }, intent_in: id, entity_type: ANSWERS, entity_in: mench.NONE }, 'p.entity_creator AS who', 'l.id', 1)]);
    return { agent: a ? N(a.entity_in) : 0, to: o ? N(o.who) : 0 };
  }
  /** What was said last in the conversation of these few, where that is not long ago: { id, hashtag, agent, to } or null @param {any} me @param {number[]} who everybody there, the reader too */
  async function last(me, who) {
    const m = await sql(me), [r] = await q(`${m.sql} SELECT p.id, p.hashtag FROM msgs s JOIN mench.active_intents p ON p.id = s.id JOIN mench.interactions c ON c.id = p.id WHERE s.who = $${m.args.length + 1}::bigint[] AND c.time > now() - make_interval(hours => $${m.args.length + 2}) ORDER BY p.id DESC LIMIT 1`, [...m.args, [...new Set(who.map(N))].sort((a, b) => a - b), MOST.goesOn]);
    return r ? { id: N(r.id), hashtag: r.hashtag, ...(await wroteIt(N(r.id))) } : null;
  }
  /** Which agents answer what this member writes to these others, and what it goes on from: { agents, after }, or null where no agent is there @param {any} me @param {{ id: any, handle: string }[]} others @param {string} words @param {{ id: any, by: any } | null} [answers] the message it answers, where its writer chose one */
  async function speaks(me, others, words, answers = null) {
    if (!(await areAgents(others.map(o => N(o.id)))).size) return null; const { all, there } = await among(me, others.map(o => N(o.id))), ids = new Set(there.map(a => a.id)), after = answers ? null : await last(me, [me.id, ...others.map(o => N(o.id))]), to = answers ? (await wroteIt(N(answers.id))).agent || -1 : 0;
    return { agents: speaking(there, { words, all, people: others.filter(o => !ids.has(N(o.id))).map(o => o.handle), answered: to, goesOn: after && after.to === N(me.id) ? after.agent : 0 }), after };
  }
  return { speaks, among };
};
Object.assign(module.exports, { speaking, fits });
