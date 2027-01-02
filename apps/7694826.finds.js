// App 7694826 on mench.com: Agents (@CustomAgents). What the agent of a site finds once everything is in, and the agents it introduces for it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody connected what their business runs on. Once all of it is in, and Genie is on for one of their homes, the agent that welcomes on that site (7694826.greet.js) writes to them a second time: what it found that nobody takes
   care of yet, and for each an agent that does. One press starts that agent: it is taken on for their project, and its loop that looks after this begins. No AI model is asked for any of this: what there is, is counted, as the
   numbers of the left menu are.

     what it says     an intent on Mench that references @FirstFindingsOfAnAgent and the agent, each alone on a line. What stands in double braces is filled in here, as in its first words: `name`, `agent`, `site`, `space` (the project they
                      run), `n` (how many things it found, and `one`), and `answers` (an AI model answers them as these agents)
     what it finds    the intents that one leads to, in its order, each a finding. Its words say what there is, with `n` for how many, `one` where it is a single one, and `stars` for what a home is held to (@StarsAHomeIsHeldTo). It references the number it goes by, one of those the left menu
                      can count (apps/7950527.js), and the agent that takes care of it, and leads to the loop of that agent a press begins
     how many         of those there are, the first @AgentsIntroducedAtFirst. One whose agent they took on already is left out

   So another finding, other words, another agent and another order are each a change on Mench, and none here.

   Each stands under the message as whatever an AI model proposes does (5699954.kept.js): it waits for their yes, and one they decline is not proposed again. It is written once to each of them, and only where a connection of theirs is
   new (@DaysAConnectionIsNew): whoever works here for long knows their agents. */
const mench = require('../interactions'), born = require('../born'), spaces = require('../spaces'), zones = require('../zones'), cron = require('./3904406.cron'), { runsAt } = require('./7704290'), { holds } = require('../rights'), { filled, called } = require('./7694826.greet');
const { FOLLOW, MENTION, NEXT, LISTED_INTENT: LISTED } = require('../ids'), MOST = require('../numbers')({ agents: 'AgentsIntroducedAtFirst', days: 'DaysAConnectionIsNew', stars: 'StarsAHomeIsHeldTo' });
const Sx = require('../say');
const N = Number, LIST = 'FirstFindingsOfAnAgent', PROPOSED = 'PMSActions', TRIES = 4, REST = 10000;      // (a number that is still being read is asked for so many times, so long after one another)
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** When a loop runs, by the clock its times are written for: 'Every day at 7:00 AM'. '' for times no few words say. Pure @param {any} spec as cron.parse gives it */
function whenOf(spec) {
  const o = spec && cron.often(spec); if (!o || o.hour === undefined) return ''; const at = new Date(Date.UTC(2000, 0, 1, o.hour, o.minute)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
  if (o.kind === 'daily') return Sx('SayEveryDayAt7amr', "Every day at {}", at);
  return o.kind === 'weekly' ? Sx('SayEveryAt374s', "Every {} at {}", o.days.map(d => DAYS[d]).join(', '), at) : '';
}
/** How many minutes the clock of a zone is behind UTC just now, as a browser says it @param {string} zone @param {number} ms */
const behind = (zone, ms) => { const t = Math.floor(ms / 60000) * 60000, day = zones.dayIn(zone, t), time = zones.timeIn(zone, t); return (t - Date.parse(day + 'T' + time + ':00Z')) / 60000; };

/* q, pool, pub     ask the database, and publish
   greet            7694826.greet.js: which agent speaks on a site, and the intent its words are
   agents           apps/7694826.js: store.held(), and doer(me, agent), who answers as it for them
   handOver         what is proposed under a message (5699954.js)
   counts, count    the numbers the left menu can count, by the handles they were born with: counts(born), whether that is one; count(born, site, me), how many, null while it is still being read
   readable(me)     the connections they read;  busy(site, me): whether one of them is still bringing something in
   makers           whose words an agent speaks: [ids];  LIMITS: the types of link that keep an intent to some;  tell(me, what): their phone */
module.exports = ({ q, pool, pub, greet, agents, handOver, counts, count, readable, busy = async () => false, makers = async () => [], LIMITS = [], tell = () => {}, rest = REST, now = Date.now, log = () => {} }) => {
  const sleep = ms => new Promise(r => { const t = setTimeout(r, ms); if (t.unref) t.unref(); }), at$ = async h => N((await born.idsOf(q, [h]))[h.toLowerCase()]) || 0;
  // whether this agent said already what it found: nothing else has it propose something itself, since what an answer proposes is its model's
  const heard = async (me, agent) => { const at = await at$(PROPOSED); return !at || (await mench.links(q, { entity_type: LISTED, entity_out: at, entity_in: N(me.id), entity_creator: N(agent.id), intent_in: mench.SOME }, '1', '', 1)).length > 0; };
  // whether one of these, the member or their project, took this agent on already (7694826.parts.js)
  const taken = async (agent, mine) => (await mench.links(q, { entity_type: FOLLOW, entity_in: N(agent.id), entity_out: mine, alone: true, if: `coalesce(l.value, '') = ''` }, '1', '', 1)).length > 0;
  // the project they run that one of their new connections is shared with, or none: { new: whether there is such a connection, space }
  async function place(me) {
    const conns = await readable(me), made = conns.length ? await mench.interactions(q, { id: conns.map(c => N(c.id)) }, 'id, time') : [], since = now() - MOST.days * 86400000, fresh = new Set(made.filter(r => +new Date(r.time) > since).map(r => N(r.id))), runs = (await spaces.of(me)).runs, p = await spaces.now();
    const of = conns.filter(c => fresh.has(N(c.id))), id = of.flatMap(c => c.spaces || []).map(N).find(s => runs.has(s)) || 0; return { new: of.length > 0, space: id ? p.byId.get(id) : null };
  }

  /* The findings an agent's words lead to, as they stand on Mench: [{ id, words, count: the handle its number was born with, agent, loop: the hashtag of what a press begins, when }]. One that is not whole is left out, and said in the log */
  async function findings(frame) {
    const by = [...new Set((await makers()).map(N))], open = `NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY(:limits::bigint[]))`, bare = `coalesce(l.value, '') = ''`;
    const rows = (await mench.links(q, { with: { p: 'intent_out' }, entity_type: NEXT, intent_in: N(frame), intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE, 'p.entity_creator': by, if: open, given: { limits: LIMITS } }, 'p.id, p.hashtag, p.body', 'l.num NULLS LAST, l.id')); if (!rows.length) return [];
    const ids = rows.map(r => N(r.id)), refs = await mench.links(q, { with: { u: 'entity_in' }, entity_type: MENTION, intent_in: ids, entity_out: mench.NONE, intent_out: mench.NONE, if: bare }, `l.intent_in, l.entity_in AS id, ${born.BORN('u')} AS born`, 'l.id'), leads = await mench.links(q, { with: { p: 'intent_out' }, entity_type: NEXT, intent_in: ids, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, p.hashtag, p.body', 'l.num NULLS LAST, l.id');
    const { of } = await agents.store.held(), loops = ['Loops', ...(await mench.entities(q, { id: await at$('Loops') }, 'handle')).map(u => u.handle)], out = [];
    for (const r of rows) {
      const its = refs.filter(x => N(x.intent_in) === N(r.id)), number = its.find(x => counts(x.born)), who = its.map(x => of.get(N(x.id))).find(Boolean), lead = leads.filter(x => N(x.intent_in) === N(r.id)).map(x => ({ tag: x.hashtag, runs: runsAt(String(x.body), loops) })).find(x => x.runs);
      const words = String(r.body).replace(/\r/g, '').split('\n').slice(1).filter(l => !/^[ \t]*[@#]\d+[ \t]*$/.test(l)).join('\n').trim();
      if (!number || !who || !words) { log('what an agent looks for first is not whole in #' + r.hashtag + ': it says what there is, and names the number and the agent for it'); continue; } out.push({ id: N(r.id), words, count: number.born, agent: who, loop: lead ? lead.tag : '', when: lead ? whenOf(lead.runs.spec) : '' });
    }
    return out;
  }
  // how many there are of each, one after another: Map(the finding → how many). What is still being read is asked for again with the others that are. A number that says nothing where there is none comes out as none
  async function many(list, site, me) {
    const out = new Map(); for (let go = 0; go < TRIES && out.size < list.length; go++) { if (go) await sleep(rest); for (const f of list) if (!out.has(f)) { const got = await count(f.count, site, me).catch(() => null), n = got && typeof got === 'object' ? got.n : got; if (n !== null && n !== undefined) out.set(f, N(n) || 0); } } return out;
  }

  /** Whether the agent of this site has something to look through now, for somebody it has not told what it found: everything they connected is in, Genie is on for a home of theirs, and a connection of theirs is new @param {any} site @param {any} me */
  async function ready(site, me) {
    const agent = me && !me.viaKey && !me.viaLoop ? await greet.on(site) : null; if (!agent || N(me.id) === N(agent.id) || !(await greet.wordsOf(agent, LIST)).id || await heard(me, agent) || !(await place(me)).new) return false;
    const homes = { count: 'countlistings' }; return !(await busy(site, me)) && (await many([homes], site, me)).get(homes) > 0;
  }
  /* What it found, written to them with an agent for each: { agent, hashtag, n }, or null where there is nothing to say */
  const writing = new Set();
  async function come(site, me) {
    const agent = await greet.on(site), key = agent && agent.id + ':' + me.id; if (!agent || writing.has(key)) return null; writing.add(key);
    try {
      const frame = await greet.wordsOf(agent, LIST), { space } = frame.id ? await place(me) : {}, found = []; if (!frame.id || await heard(me, agent)) return null; const zone = space ? (await zones.now(q)).of(space.id) : (await zones.now(q)).site, mine = [N(me.id), ...(space ? [N(space.id)] : [])];
      const all = []; for (const f of await findings(frame.id)) if (!(await taken(f.agent, mine))) all.push(f);
      for (const [f, n] of [...await many(all, site, me)].sort((a, b) => all.indexOf(a[0]) - all.indexOf(b[0]))) if (n > 0 && found.length < MOST.agents) { const says = filled(f.words, { n, one: n === 1, stars: MOST.stars }); if (says && says.says) found.push({ ...f, n, says: says.says }); }
      if (!found.length) { log('agent ' + agent.id + ' found nothing that waits for an agent, for member ' + me.id); return null; }
      const starts = await holds(me, 'MayStartLoops'), answers = !!(await agents.doer({ ...me, viaLoop: true }, found[0].agent).catch(() => null)), said = filled(frame.words, { name: called(me.name || me.handle), agent: agent.name, site: site.name, space: space ? space.name : '', n: found.length, one: found.length === 1, answers }); if (!said || !said.says) return null;
      const done = await pub.publish(pool, q, { site, me: { id: agent.id, handle: agent.handle, name: agent.name, admin: false }, text: said.says + '\n\n;@' + me.handle, language: 'en', trusted: true });
      const n = await handOver(me, site, { by: agent.id, answer: N(done.id), key: 'adopt', rows: found.map(f => ({ what: '@' + f.agent.handle, for: space ? '@' + space.handle : '', because: [f.says, String(f.agent.about || '').split('\n')[0].slice(0, 300), ...(starts ? [f.when] : [])].filter(Boolean), ...(starts && f.loop ? { begins: f.loop, clock: behind(zone, now()), now: answers } : {}) })) });
      log('agent ' + agent.id + ' told member ' + me.id + ' what it found, and introduced ' + n + ' agents'); tell(me, { title: agent.name, body: said.says.split('\n')[0].slice(0, 200), to: '/messages/@' + agent.handle, tag: 'finds' + agent.id }); return { agent, hashtag: done.hashtag, n };
    } finally { writing.delete(key); }
  }
  return { ready, come, findings };
};
Object.assign(module.exports, { whenOf, behind, LIST });
