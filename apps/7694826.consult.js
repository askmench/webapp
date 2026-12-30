// App 7694826 on mench.com: Agents (@CustomAgents). One agent asked by another, within one answer.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An agent that needs what another one knows asks it (the action of the skill #AskAnotherAgent, apps/5699954.doing.js) and goes on with what it was told. The one that is asked is told what it is for, what its own intents say and the notebook it
   keeps with this member, and looks into what they name, all as the member who asked the first (apps/7694826.store.js). It answers in words to the first one alone:

     by the same key    it is the same AI model, asked once more. What that takes is part of what the answer took, and a limit the member set on the one that is asked holds for it
     nobody further     it asks no other agent, so nothing goes round in circles; and an answer asks no more of them than Mench says (@AgentsAskedInAnAnswer)
     nothing by itself  what it would change stands beside what the first one would, and waits for the same yes. What it read is kept with what the first one read (`within`, apps/5699954.js) */
const Sx = require('../say');
const { PmsError } = require('./43017'), standard = require('./7880038');
const skill = require('../skills').reads({ AnswerAnotherAgent: { needs: 'by, member' } });
const MOST = require('../numbers')({ asked: 'AgentsAskedInAnAnswer' });
const low = s => String(s || '').trim().replace(/^@/, '').toLowerCase(), refuse = say => { throw new PmsError(say, { kind: 'asked' }); };

/* What apps/3467924.js hands it, for every answer:  agents (apps/7694826.js), acts (apps/5699954.js), told(agent, words), notebook(agent), past(agent), ask(system, parts), rules, question(values), planOf, plusUsed, masks: { out, back, backIn }, never(words)
     me, agent     who asks, and the agent that answers them
     acting        what the first one's dealings with the apps were set up with (apps/5699954.js), and `through` what they are
   Gives { consult(agent, question), took(): what was used since it was asked last } */
module.exports = ({ me, agent, agents, acts, acting, through, told, notebook, past, ask, rules, question, planOf, plusUsed, masks, never, log = () => {} }) => {
  let n = 0, used = null;
  async function consult(called, words) {
    const all = await agents.usable(me), who = all.find(a => low(a.handle) === low(called)) || all.find(a => low(a.name) === low(called));
    if (!who) refuse(Sx('SayNoAgentHereIsCalled228c', "No {agent} here is called {}", String(called).slice(0, 80))); if (agent && who.id === agent.id) refuse(Sx('SayThatIsYourself', "That is yourself"));
    if (n >= MOST.asked) refuse(Sx('SayOtherAgentsWereAskedAlreadyTheMostInOneAnswe3p5v', "{} other {agents} were asked already, the most in one answer", MOST.asked)); n++;
    const stop = await past(who); if (stop) refuse(stop);
    const book = await notebook(who), role = [await agents.roleOf(who, book && { ...book, on: false }, me), skill('AnswerAnotherAgent', { by: agent ? agent.handle : me.handle, member: me.handle })].join('\n\n'), word = never(role + '\n' + words); if (word) refuse(Sx('SayThatHoldsAWordItsMemberNeverSends', "That holds a word its {member} never sends"));
    const got = await told(who, words), its = await acts.acting(me, acting.intent, { ...acting.how, among: await agents.usesOf(who, me), agent: await agents.armed(who, me), consult: null, within: through() });
    const asks = question({ role, words, entities: got.text, connections: '' }); let answer = null;
    for (;;) {
      const said = its ? masks.out(its.said()) : ''; answer = await ask([rules, its && masks.out(its.rules)].filter(Boolean).join('\n\n'), [{ text: masks.out(asks), cache: !!its }, ...(said ? [{ text: said }] : [])], !!its);
      if (answer.used) used = plusUsed(used, answer.used); if (answer.error || !its) break;
      const wants = its.wants(answer.text); if (!wants) break; await its.round(masks.backIn(wants));
    }
    log('[ai] agent ' + who.id + ' was asked within an answer by agent ' + (agent ? agent.id : 0) + ' for member ' + me.id); if (answer.error) refuse(Sx('SayDidNotAnswer50me', "{} did not answer", who.name));
    return { agent: '@' + who.handle, says: masks.back(standard.wordsOf(planOf(answer.text))) };
  }
  return { consult, took() { const x = used; used = null; return x; } };
};
module.exports.MOST = MOST;
