// App 7694826 on mench.com: Agents (@CustomAgents). Which of what guides an agent disagree with each other.
// What Mench is, in full: https://mench.com/about
'use strict';
/* One press, one question to an AI model of whoever presses, with their own key: what guides the agent is put before it, as it answers them or a space they run, numbered (apps/7694826.js, madeFor), and it says which of them cannot both be kept, why, and
   which one to change. Nothing is changed by it. What it found is kept as an intent by that model, limited to whoever asked, which leads to each intent it names, so it can be read again without asking.

   It names them by their number, and one it was not shown is left out (pairsOf): nothing it writes becomes a link by itself. */
const skill = require('../skills').reads({ FindWhatDisagrees: { needs: 'agent', may: 'most', lists: { parts: 'number, kind, title, says' }, holds: ['"pairs"'], both: true } });
const Sx = require('../say');
const MOST = require('../numbers')({ pairs: 'DisagreementsFoundAtOnce', hour: 'DisagreementsLookedForAnHour', each: 'CharactersToldOfAnIntentOfAnEntity' }), often = require('../often');
const one = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);

/** What a model found, by the numbers it was shown: [{ a, b, why, fix }]. null where it cannot be read. Pure @param {string} raw @param {any[]} parts */
function pairsOf(raw, parts) {
  const t = String(raw || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''), i = t.indexOf('{'), j = t.lastIndexOf('}'); let got = null; if (i < 0 || j <= i) return null; try { got = JSON.parse(t.slice(i, j + 1)); } catch (e) { return null; } if (!got || !Array.isArray(got.pairs)) return null;
  const met = new Set(); return got.pairs.map(p => ({ a: parts[Number(p && p.a) - 1], b: parts[Number(p && p.b) - 1], why: one(p && p.why, 400), fix: one(p && p.fix, 400) })).filter(p => { if (!p.a || !p.b || p.a === p.b || !p.why) return false; const key = [p.a.tag, p.b.tag].sort().join(); return !met.has(key) && !!met.add(key); }).slice(0, MOST.pairs);
}
/** The same as it is kept, a line for each. Pure @param {any[]} pairs */
const saidOf = pairs => (pairs.length ? pairs.map(p => '“' + p.a.title + '” and “' + p.b.title + '”: ' + p.why + (p.fix ? ' ' + p.fix : '')).join('\n') : Sx('SayNothingHereDisagrees3hjz', "Nothing here disagrees."));

/* ai          resolveModel(me, to), aside(site, me, …): a question to a member's own model, with their key (apps/3467924.js)
   parts(me, handle, whose)   what guides the agent as it answers them: { agent: { handle, name }, parts: [{ kind, tag, title, words, by }] } */
module.exports = ({ ai, parts, Say, Refuse, log = () => {} }) => {
  const pressed = often(() => MOST.hour);
  async function find(site, me, { agent, whose = '', to = '' }) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteAsksForThis', "Only a person signed in on the {site} asks for this")); const got = await parts(me, agent, whose); if (got.parts.length < 2) return { ok: true, agent: got.agent.handle, pairs: [], looked: got.parts.length };
    const d = await ai.resolveModel(me, to); if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const told = skill.both('FindWhatDisagrees', { agent: got.agent.name, most: MOST.pairs, parts: got.parts.map((p, i) => ({ number: i + 1, kind: p.kind, title: p.title, says: one(p.words, MOST.each) })) }); let pairs = null;
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', may: () => pressed(me.id), system: told.system, text: told.text, limits: [';@' + me.id], refs: [got.agent.handle], title: Sx('SayWhatDisagreesIn3xy4', "What disagrees in {}", got.agent.name), reshape: raw => { pairs = pairsOf(raw, got.parts); return pairs ? saidOf(pairs) : ''; },
      more: () => [...new Set((pairs || []).flatMap(p => [p.a.tag, p.b.tag]))].map(t => '#' + t) });
    log('member ' + me.id + ' had @' + got.agent.handle + ' looked through for what disagrees: ' + (pairs || []).length); return { ok: true, agent: got.agent.handle, looked: got.parts.length, pairs: pairs || [], kept: made.hashtag, by: made.by, cost: made.cost };
  }
  return { find };
};
Object.assign(module.exports, { pairsOf, saidOf });
