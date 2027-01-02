// App 7694826 on mench.com: Agents (@CustomAgents). The agent that welcomes whoever comes to a site for the first time.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A site may have an agent that speaks first. Which it is, is one of the choices of its Website Settings: the agents to choose from stand under @AgentThatWelcomes, each of them one that everybody may ask (apps/7694826.store.js), and
   the site stands under the one it chose, as every choice of a profile does (apps/42145.js). Whoever signs in on that site and never heard from its agent finds a message of it in Messages, which only they and the administrators read. It
   is written once for each of them, and the first time somebody signs in there they are taken to it. A site that chose none welcomes nobody.

     what it says   an intent on Mench that references @FirstWordsOfAnAgent and the agent, each alone on a line. No AI model writes it, so it costs nothing. Its first line names the intent, the next is what the message begins with, and what
                    stands in double braces is filled in here (`filled`), as in an instruction to a model (skills.js): a word, or lines that are said only where they are true
     name           whoever it is for, as they are called: the first of their names
     agent, site    the agent, and the site they signed in on
     runs, cleans, works, owns, stays, new      what they are there, one of these and no more, the first that holds: whoever runs the space the site is; whoever has a task of a home and of a stay there, as a cleaning is;
                    whoever is in a project, or has a task; a homeowner; a guest; and whoever is none of them
     space          the first space they are in
     next           the first of their tasks from today on that is not done, with its day; and `at`, its address
     others         there is somebody they share a project with
     answers        an AI model answers them as this agent: one of their own, or one that somebody shared with their project (agentDoer, apps/3467924.js)
     soon           none does yet, and one will from the day Genie is on for a home of theirs: the AI that is in what Genie costs (5733853.included.js)

   A line of it that references @YouCouldAsk is nothing the agent says: it is what somebody could ask it first, and stands under the message as a button until they have written something.

   Whom it could answer nothing, since no AI model answers them as this agent and they may connect none of their own (@MayConnectAIModels, rights.js), it says nothing to. It does once one of these is so. */
const mench = require('../interactions'), born = require('../born'), skills = require('../skills'), spaces = require('../spaces'), { holds } = require('../rights'), { made } = require('../memory');
const { INCLUDE, MENTION, INCLUDES_ANY, PIN_ENTITY: PIN } = require('../ids');
const N = Number, FIELD = 'AgentThatWelcomes', WORDS = 'FirstWordsOfAnAgent', ASK = 'YouCouldAsk', ARE = ['runs', 'cleans', 'works', 'owns', 'stays', 'new'], MARK = '\u0004', DID = require('../numbers')({ days: 'DaysATaskSaysWhatSomebodyDoes' }), PLACED = [INCLUDE, PIN];
const one = v => String(v ?? '').replace(/\s+/g, ' ').trim();
/** The first of somebody's names, as they are spoken to. An account that is called by one word is spoken to by it @param {string} name */
const called = name => one(name).split(' ')[0] || one(name);
/** What such an intent comes to for one reader: { says, asks }, or null where its braces do not close. `words`: it, without its title and the lines that only reference; a question begins with MARK. Pure @param {string} words @param {Record<string, any>} vals */
function filled(words, vals) {
  const { nodes, error } = skills.compile(words); if (error) return null; const lines = skills.render(nodes, vals).split('\n'), asks = lines.filter(l => l.startsWith(MARK)).map(l => one(l.slice(1))).filter(Boolean);
  return { says: lines.filter(l => !l.startsWith(MARK)).join('\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(), asks: [...new Set(asks)].slice(0, 4) };
}

/* q, pool, pub     ask the database, and publish
   agents           apps/7694826.js: store.held(), and doer(me, agent), who answers as it for them
   soon             soon(me): whether an AI model answers them once Genie is on for a home of theirs
   makers           whose words an agent speaks: [ids]
   tasks            tasks(site, me): their tasks, as Tasks lists them
   today, dayOf     the day it is on a site, and how a day is written: dayOf('2026-12-31', me)
   LIMITS           the types of link that keep an intent to some */
module.exports = ({ q, pool, pub, agents, soon = async () => false, makers = async () => [], tasks = async () => [], today = async () => new Date(now()).toISOString().slice(0, 10), dayOf = d => d, LIMITS = [], now = Date.now, log = () => {} }) => {
  // The agent of each site that chose one: Map(the site's id → the agent)
  const sites = () => made('the agent that welcomes on each site', async () => {
    const field = N(await born.idOf(q, FIELD)) || 0, all = field ? (await mench.links(q, { entity_in: field, entity_out: mench.SOME, entity_type: PLACED, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)) : [], { of } = all.length ? await agents.store.held() : { of: new Map() }, some = all.filter(id => of.has(id));
    return new Map((some.length ? await mench.links(q, { entity_in: some, entity_out: mench.SOME, entity_type: PLACED, alone: true }, 'l.entity_in AS agent, l.entity_out AS site', 'l.id') : []).map(r => [N(r.site), of.get(N(r.agent))]));
  });
  const on = async site => (site ? (await sites()).get(N(site.id)) || null : null);
  // What an agent says first, as it stands on Mench: { id, words }, the intent and what it says, with no words where nobody wrote it any. Lines that only reference are left out, and a question is marked. `of`: another list of words an agent says by
  // itself (7694826.finds.js)
  async function wordsOf(agent, of = WORDS) {
    const at = await born.idsOf(q, [of, ASK]), field = N(at[of.toLowerCase()]) || 0, ask = N(at[ASK.toLowerCase()]) || 0, by = [...new Set([...(await makers()).map(N), N(agent.makerId)])].filter(Boolean); if (!field) return { id: 0, words: '' };
    const alone = (a, of) => `EXISTS (SELECT 1 FROM mench.active_links ${a} WHERE ${a}.intent_in = p.id AND ${a}.entity_in = ${of} AND ${a}.entity_type = ${MENTION} AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL AND coalesce(${a}.value, '') = '')`;
    const [row] = await mench.intents(q, { entity_creator: by, if: alone('a', ':field') + ' AND ' + alone('b', ':agent') + ' AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY(:limits::bigint[]))', given: { field, agent: agent.id, limits: LIMITS } }, 'p.id, p.body', 'p.id DESC', 1); if (!row) return { id: 0, words: '' };
    const lines = String(row.body).replace(/\r/g, '').split('\n').slice(1).map(l => { const m = /^[ \t]*@(\d+)(?:[ \t]+(\S.*))?$/.exec(l); return !m ? (/^[ \t]*#\d+[ \t]*$/.test(l) ? null : l) : N(m[1]) === ask && m[2] ? MARK + m[2] : [field, agent.id].includes(N(m[1])) && !m[2] ? null : l; }).filter(l => l !== null).join('\n');
    return { id: N(row.id), words: pub.named(lines, await pub.lookup(q, [lines], [])).replace(/[\u200b\u2060]/g, '').trim() };
  }

  /* Who somebody is here, by what stands on Mench and by nothing else: the blanks above */
  async function who(site, me, agent) {
    const p = await spaces.now(), how = await spaces.of(me), here = p.byId.has(N(site.id)) ? new Set([N(site.id), ...spaces.under(p, N(site.id))]) : new Set(), own = [...how.in.keys()].map(id => p.byId.get(id)).filter(t => t && !t.archived).sort((a, b) => here.has(b.id) - here.has(a.id)), day = new Date(now() - DID.days * 86400000).toISOString();
    const all = (await tasks(site, me).catch(e => { log('the tasks of member ' + me.id + ' could not be read: ' + e.message); return []; })).filter(t => t.forMe), mine = all.filter(t => !t.done || String(t.stateAt ? new Date(t.stateAt).toISOString() : '') > day), open = all.filter(t => !t.done && !t.under).sort((a, b) => String(a.due || a.start || '9').localeCompare(String(b.due || b.start || '9')));
    const at = await born.idsOf(q, ['Reservations', 'Listings', 'HomeOwners', 'Guests']), of = h => N(at[h.toLowerCase()]) || 0, stands = async list => !!list && (await mench.links(q, { entity_in: list, entity_out: me.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length > 0;
    const about = list => `EXISTS (SELECT 1 FROM mench.active_links r JOIN mench.active_links o ON o.entity_out = r.entity_in AND o.entity_in = ${list} AND o.entity_type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL WHERE r.intent_in = p.id AND r.entity_type = ${MENTION} AND r.entity_out IS NULL AND r.intent_out IS NULL)`;
    const cleans = mine.length > 0 && of('Reservations') > 0 && of('Listings') > 0 && (await mench.intents(q, { id: mine.slice(0, 200).map(t => N(t.id)), if: about(of('Reservations')) + ' AND ' + about(of('Listings')) }, '1', '', 1)).length > 0;
    const onDay = t => String(t.due || t.start || '').slice(0, 10), from = await today(site), runs = how.runs.has(N(site.id)), next = open.find(t => onDay(t) >= from) || open.find(t => !onDay(t)) || null, when = next && onDay(next);      // (what was left behind on an earlier day is not what comes next)
    const is = runs ? 'runs' : cleans ? 'cleans' : own.length || mine.length ? 'works' : await stands(of('HomeOwners')) ? 'owns' : await stands(of('Guests')) ? 'stays' : 'new';
    const answers = !!(await agents.doer(me, agent).catch(() => null));
    return { name: called(me.name || me.handle), agent: agent.name, site: site.name, ...Object.fromEntries(ARE.map(k => [k, k === is])), space: own.length ? own[0].name : '', next: next ? one(next.title).slice(0, 120) + (when ? ', ' + dayOf(when, me) : '') : '', at: next ? 'https://' + site.host + '/' + next.hashtag : '',
      others: own.some(t => t.people.size > 1), answers, soon: !answers && !!(await soon(me).catch(() => false)) };
  }
  const said = async (site, me, agent) => { const { words } = await wordsOf(agent), got = words ? filled(words, await who(site, me, agent)) : null; if (words && !got) log('what agent ' + agent.id + ' says first cannot be read: its braces do not close'); return got; };

  const talks = async (me, agent) => (await holds(me, 'MayConnectAIModels')) || !!(await agents.doer(me, agent).catch(() => null));      // whether it can answer them, or could
  // whether this agent spoke to them already: a message of its own that is kept to them. (`run`: asked again with nobody else writing, so that it is said once)
  const heard = async (ask, me, agent) => (await mench.links(ask, { with: { p: 'intent_in' }, entity_in: me.id, entity_type: INCLUDES_ANY, 'p.entity_creator': agent.id, if: 'l.entity_out IS NULL AND l.intent_out IS NULL' }, '1', '', 1)).length > 0;
  /* Somebody is signed in on this site. Answers the agent where it speaks to them for the first time now, and null where there is nothing to say: { agent, hashtag }. Asked at every page they open, so what was found once is kept */
  const known = new Map(), busy = new Map();
  async function come(site, me) {
    const agent = me && !me.viaKey && !me.viaLoop ? await on(site) : null; if (!agent || N(me.id) === agent.id) return null;
    const key = agent.id + ':' + me.id; if (known.has(key)) return null; if (busy.has(key)) return busy.get(key);
    const work = (async () => {
      if (await heard(q, me, agent)) { known.set(key, true); return null; } if (!(await talks(me, agent))) return null;
      const got = await said(site, me, agent); if (!got || !got.says) return null;
      class Heard extends Error {}
      try {
        const done = await pub.publish(pool, q, { site, me: { id: agent.id, handle: agent.handle, name: agent.name, admin: false }, first: async run => { if (await heard(run, me, agent)) throw new Heard(); return got.says + '\n\n;@' + me.handle; }, language: 'en', trusted: true });
        known.set(key, true); log('agent ' + agent.id + ' welcomed member ' + me.id + ' on site ' + site.id); return { agent, hashtag: done.hashtag };
      } catch (e) { if (e instanceof Heard) { known.set(key, true); return null; } throw e; }
    })().finally(() => busy.delete(key));
    if (known.size > 50000) known.clear(); busy.set(key, work); return work;
  }
  /** whether they may still have to be spoken to here: answered from memory, for the question every page asks */
  const due = async (site, me) => { const agent = me && !me.viaKey && !me.viaLoop ? await on(site) : null; return !!agent && N(me.id) !== agent.id && !known.has(agent.id + ':' + me.id); };
  // What somebody could ask it first, by who they are: for the conversation, while they have written nothing in it. [] where this is not the agent of the site
  const asks = async (site, me, id) => { const agent = await on(site); if (!agent || agent.id !== N(id) || !(await talks(me, agent))) return []; const got = await said(site, me, agent); return got ? got.asks : []; };
  // whether it answers them here only later on, from the day Genie is on for a home of theirs: for the conversation with it, while nobody answers. false where this is not the agent of the site
  const later = async (site, me, id) => { const agent = await on(site); return !!agent && agent.id === N(id) && !(await agents.doer(me, agent).catch(() => null)) && !!(await soon(me).catch(() => false)); };
  return { on, due, come, asks, later, who, said, wordsOf };
};
Object.assign(module.exports, { filled, called, FIELD, WORDS, MARK });
