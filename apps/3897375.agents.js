// App 3897375 on mench.com: Tasks (@tasks). A task that is given to an agent, and a piece of work that takes several tasks and days.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A task is given to an agent as it is to a person, with +@ and its name. The agent does it with an AI model of whoever wrote the task, and answers beneath it:

     when        as soon as it is written. Where it leads to tasks that are not done yet, once the last of them is: what has to be done first is a step of it, as everywhere in Tasks. And not before the day it may start after
     what of it  it says itself whether all of it is done with its answer ("finished", apps/7694826.js). Then the task is set to Finished, by the agent, and the task above it goes on. Where what it proposed waits for a yes of
                 its member it is Working until the last of it was carried out, or its time passed with nobody's word (`over`). Where somebody has to do something first it stays as it was: a reply beneath its answer goes on with it, and can finish it

   Nothing is kept for this: who has a task, how it stands and what it waits for are links of it, and that it was begun is seen from the answer beneath it. So a server that stopped begins what was left (`due`).

   A piece of work (`start`) is one task given to an agent, which leads to the tasks it is made of, each given to a person or to an agent. Each leads to those that come before it. An agent proposes the whole of it
   (begin_work, apps/5699954.doing.js) and its member says yes once. A loop of that agent's leads to it as well, and looks how it stands: so it ends by itself when the work is done (apps/3904406.ends.js).

   `told`: how each task among some intents stands, in words, and which answer stands last beneath it. So whatever AI model is told a tree of tasks knows who has each, by when, whether it is done and what came of it (apps/7723776.context.js). */
const mench = require('../interactions'), given = require('../given'), zones = require('../zones'), spaces = require('../spaces'), { NEXT, REPLY, LISTED_INTENT: LISTED } = require('../ids');
const MOST = require('../numbers')({ up: 'LevelsOfSteps', again: 'MinutesUntilAnAgentIsAskedAgain', once: 'AgentsTasksBegunAtOnce' });
const Sx = require('../say');
const { holds } = require('../rights');
const N = Number, LINK = { entity_out: mench.NONE, intent_out: mench.NONE }, LEAD = { entity_in: mench.NONE, entity_out: mench.NONE };

/** The places of these steps in an order in which each comes after those it waits for. One that waits for itself, straight or around a corner, is taken where it stands. Pure @param {{ after?: number[] }[]} steps @returns {number[]} */
function orderOf(steps) { const out = [], on = new Set(), met = new Set(), go = i => { if (met.has(i) || on.has(i) || !steps[i]) return; on.add(i); for (const a of steps[i].after || []) go(a); on.delete(i); met.add(i); out.push(i); }; steps.forEach((s, i) => go(i)); return out; }
/** The words of one of them, as a task has them. Pure @param {{ title: string, details?: string, who?: string, due?: string }} s @param {{ space?: string, due: string, first: string[] }} x */
const stepText = (s, x) => [s.title, ...(s.details ? ['', s.details] : []), '', ...(s.who ? ['+@' + s.who] : []), ...(x.space ? ['@' + x.space] : []), ...(s.due ? ['@' + x.due + ' ' + s.due] : []), ...x.first.map(t => '#' + t)].join('\n');

/* tasks               the app itself (apps/3897375.js)
   among(ids)          which of these entities are agents; every(): all there are
   ask(site, me, intent)   an AI model is asked what an intent asks (apps/3467924.js, wake)
   as(member, site, work)  something done in a member's name while they are away
   after(what, x)      what a change sets off (apps/7931624.js)
   publish(site, me, body)   an intent of theirs, as the window New writes one
   loopText(x)         the words of a loop (apps/5699954.doing.js)
   waiting(me, answers) how many of the changes these answers proposed still wait for this member, how many were carried out, and how many nobody decided in their time: { waits, done, over } */
module.exports = ({ q, tasks, among, every = async () => [], ask, as, after, publish, loopText, names, waiting = async () => ({ waits: 0, done: 0, over: 0 }), log = () => {}, now = Date.now }) => {
  const begun = new Map();      // what was begun by this server a moment ago: two steps that are finished together begin what comes after them once
  /** The agents these intents are given to: Map(its number → [agents]) @param {number[]} ids */
  async function holders(ids) {
    const rows = ids.length ? await mench.links(q, { intent_in: ids, entity_in: mench.SOME, ...LINK, if: given.WORKS('l') }, 'l.intent_in, l.entity_in', 'l.id') : [], are = rows.length ? await among([...new Set(rows.map(r => N(r.entity_in)))]) : new Set(), out = new Map();
    for (const r of rows) if (are.has(N(r.entity_in))) out.set(N(r.intent_in), [...new Set([...(out.get(N(r.intent_in)) || []), N(r.entity_in)])]); return out;
  }
  // whether the day, with its hour where it has one, before which a task may not be begun is still ahead, by the clock of its space
  async function ahead(id, k) {
    const [l] = k.start ? await mench.links(q, { intent_in: id, entity_in: k.start, ...LINK }, 'l.value', 'l.id DESC', 1) : [], day = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String((l && l.value) || '').trim()); if (!day) return false;
    const [p, z] = [await spaces.now(), await zones.now(q)], at = (await mench.links(q, { intent_in: id, entity_in: mench.SOME, ...LINK }, 'l.entity_in', 'l.id')).map(r => N(r.entity_in)).find(x => p.byId.has(x)), w = zones.wall(at ? z.of(at) : z.site, now());
    return day[1] > w.day || (day[1] === w.day && !!day[2] && day[2] > w.time);
  }
  /** Why this agent does not begin this task now: 'done' (or put away), 'steps' (something under it is open) or 'day' (it is too early). '' where it begins, null where the intent is no task of this agent's @param {any} id @param {any} agent @returns {Promise<string | null>} */
  async function waits(id, agent) {
    if (!((await holders([N(id)])).get(N(id)) || []).includes(N(agent))) return null; const s = (await tasks.states([N(id)])).get(N(id)); if (!s) return null;
    const k = await tasks.known(), away = k.archive && (await mench.links(q, { entity_type: LISTED, entity_out: k.archive, intent_in: N(id), intent_out: N(id) }, '1', '', 1)).length > 0; return k.done.has(s.state) || away ? 'done' : (await tasks.open([N(id)])).get(N(id)) ? 'steps' : (await ahead(N(id), k)) ? 'day' : '';
  }
  /** The task this intent is, or goes on from, that is given to this agent: its number, or 0 @param {any} id @param {any} agent */
  async function of(id, agent) {
    for (let at = [N(id)], met = new Set(at), d = 0; at.length && d < MOST.up; d++) {
      const held = await holders(at), its = at.filter(x => (held.get(x) || []).includes(N(agent))), are = its.length ? await tasks.states(its) : new Map(), t = its.find(x => are.has(x)); if (t) return t;
      at = (await mench.links(q, { entity_type: REPLY, intent_in: at, intent_out: mench.SOME, ...LEAD }, 'DISTINCT l.intent_out AS id')).map(r => N(r.id)).filter(x => !met.has(x) && met.add(x));
    }
    return 0;
  }
  // it is asked now, in the name of whoever wrote the task and on the site it was written on
  async function begin(task, agent) {
    const key = task + ':' + agent, t = now(); for (const [x, at] of begun) if (t - at > MOST.again * 60000) begun.delete(x); if (begun.has(key)) return false; begun.set(key, t);
    const [p] = await mench.intents(q, { id: task }, 'p.id, p.hashtag, p.entity_creator AS creator'), [c] = p ? await mench.interactions(q, { id: task }, 'c.entity_domain AS site') : []; if (!p) return false;
    log('agent ' + agent + ' begins task ' + task); return !!(await as(N(p.creator), c ? N(c.site) : 0, async (site, me) => { await ask(site, me, { id: N(p.id), hashtag: p.hashtag, added: { entities: [N(agent)], intents: [] } }); return true; }));
  }
  /** What comes after a task that is done: each task it is a step of, straight or through steps that are none themselves, is begun by the agent it is given to, where nothing under it is open any more @param {any} id */
  async function goOn(id) {
    let n = 0; for (let at = [N(id)], met = new Set(at), d = 0; at.length && d < MOST.up; d++) {
      const ups = (await mench.links(q, { entity_type: NEXT, intent_out: at, intent_in: mench.SOME, ...LEAD }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)).filter(x => !met.has(x) && met.add(x)), are = await tasks.states(ups), held = await holders(ups.filter(x => are.has(x)));
      for (const [task, who] of held) for (const agent of who) if ((await waits(task, agent)) === '' && await begin(task, agent)) n++; at = ups.filter(x => !are.has(x));
    }
    return n;
  }
  const site$ = async id => { const [c] = await mench.interactions(q, { id }, 'c.entity_domain AS site'); return c ? N(c.site) : 0; };
  // how a task stands from now on, said by the agent: what follows a change of it follows this one too
  async function set(site, me, task, agent, state) {
    const [p] = await mench.intents(q, { id: task }, 'p.id, p.hashtag'); if (!p) return false; await tasks.settle({ id: agent.id, handle: agent.handle, site: N(site && site.id) || await site$(task) }, { task: p.hashtag, state });
    await after('WhenTheStatusOfATaskChanges', { site, me, done: { id: N(p.id), hashtag: p.hashtag }, state, closed: (await tasks.known()).done.has(state) || undefined }); log('agent ' + agent.id + ' set task ' + task + ' to ' + state); return true;
  }
  /** What an answer of an agent's means for the task it was given: `finished`, it says that all of it is done; `waits`, something it proposed waits for a yes @param {any} site @param {any} me @param {{ task: number, agent: { id: number, handle: string }, finished?: boolean, waits?: boolean }} x */
  async function answered(site, me, { task, agent, finished = false, waits: held = false }) { const s = (await tasks.states([N(task)])).get(N(task)); if (!finished || !s || (await tasks.known()).done.has(s.state)) return ''; const to = held ? 'Working' : 'Finished'; return s.state !== to && await set(site, me, N(task), agent, to) ? to : ''; }
  /** A member said yes or no to something an answer proposed. Once nothing of it waits any more, the task its agent was given is done where anything was carried out, and open again where nothing was @param {any} site @param {any} me @param {any} answer */
  async function decided(site, me, answer) {
    const { waits: left, done } = await waiting(me, N(answer)); if (left) return '';
    for (const agent of await among((await mench.links(q, { intent_in: N(answer), entity_in: mench.SOME, ...LINK }, 'DISTINCT l.entity_in AS id')).map(r => N(r.id)))) { const task = await of(answer, agent), s = task ? (await tasks.states([task])).get(task) : null; if (!s || s.state !== 'Working') continue;
      const [u] = await mench.entities(q, { id: agent }, 'id, handle'), to = done ? 'Finished' : 'Pending'; if (await set(site, me, task, { id: N(u.id), handle: u.handle }, to)) return to; } return '';
  }
  /** The tasks of agents whose time has come and that were not begun: what a server left as it stopped, and what was not to be begun before today. Gives how many were begun */
  async function due() {
    const k = await tasks.known(), all = k ? await every() : []; if (!all.length) return 0;
    const open = `NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_out = l.intent_in AND s.intent_in = l.intent_in AND s.entity_type = :listed AND s.entity_out = ANY(:past::bigint[]))`, unanswered = 'NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_out = l.intent_in AND r.entity_type = :reply AND r.intent_in IS NOT NULL)';
    const rows = await mench.links(q, { entity_in: all, intent_in: mench.SOME, ...LINK, if: `${given.WORKS('l')} AND ${open} AND ${unanswered}`, given: { listed: LISTED, reply: REPLY, past: [...k.stateOf].filter(([, s]) => s !== 'Pending').map(([id]) => N(id)) } }, 'l.intent_in, l.entity_in', 'l.id DESC', 400);
    let n = 0; for (const r of rows) { if (n >= MOST.once) break; if ((await waits(N(r.intent_in), N(r.entity_in))) === '' && await begin(N(r.intent_in), N(r.entity_in))) n++; } return n;
  }
  /** The tasks an agent waits in for a yes that does not come any more, since the time of all it proposed there has passed (apps/5699954.kept.js): each is open again, or done where part of it was carried out. Gives how many */
  async function over() {
    const k = await tasks.known(), all = k ? await every() : [], working = k ? [...k.stateOf].filter(([, s]) => s === 'Working').map(([id]) => N(id)) : []; let n = 0; if (!all.length || !working.length) return n;
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: all, intent_in: mench.SOME, ...LINK, given: { listed: LISTED, working }, if: `${given.WORKS('l')} AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_out = l.intent_in AND s.intent_in = l.intent_in AND s.entity_type = :listed AND s.entity_out = ANY(:working::bigint[]))` }, 'l.intent_in AS id, l.entity_in AS agent, p.entity_creator AS creator', 'l.id', 200);
    for (const t of rows) {
      const said = []; for (let at = [N(t.id)], d = 0; at.length && d < MOST.up; d++) { at = (await mench.links(q, { entity_type: REPLY, intent_out: at, intent_in: mench.SOME, ...LEAD }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)).filter(x => !said.includes(x)); said.push(...at); }
      if (said.length && await as(N(t.creator), await site$(N(t.id)), async (site, me) => { const w = await waiting(me, said), [u] = w.over && !w.waits ? await mench.entities(q, { id: N(t.agent) }, 'id, handle') : []; return !!u && set(site, me, N(t.id), { id: N(u.id), handle: u.handle }, w.done ? 'Finished' : 'Pending'); })) n++;
    }
    return n;
  }
  /** How each of these intents stands that is a task, in a line, and the last answer beneath it: Map(its number → { line, last }) @param {number[]} ids @returns {Promise<Map<number, { line: string, last: number }>>} */
  async function told(ids) {
    const are = ids.length ? await tasks.states(ids) : new Map(), list = [...are.keys()], out = new Map(); if (!list.length) return out; const k = await tasks.known();
    const rows = await mench.links(q, { with: { u: 'entity_in' }, intent_in: list, ...LINK, given: { due: k.due }, if: `(l.entity_in = :due OR ${given.WORKS('l')})` }, `l.intent_in, l.entity_in, l.value, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id');
    const last = new Map((await mench.links(q, { entity_type: REPLY, intent_out: list, intent_in: mench.SOME, ...LEAD, by: 'l.intent_out' }, 'l.intent_out AS task, max(l.intent_in) AS id')).map(r => [N(r.task), N(r.id)]));
    for (const id of list) { const its = rows.filter(r => N(r.intent_in) === id), who = its.filter(r => N(r.entity_in) !== k.due), day = its.find(r => N(r.entity_in) === k.due && r.value);
      out.set(id, { line: [Sx('SayATask1e5f', "{A task}: {}", are.get(id).state), who.length ? Sx('SayGivenTo7td7', "Given to {}", who.map(r => r.name + ' (@' + r.handle + ')').join(', ')) : Sx('SayGivenToNobodyYet0sp4', "given to nobody yet"), day ? Sx('SayDue7p0u', "Due {}", String(day.value).slice(0, 16)) : ''].filter(Boolean).join('. ') + '.', last: last.get(id) || 0 }); }
    return out;
  }
  /** Writes a piece of work, as this member: each task it is made of, the one they all lead up to, which is the agent's, and the loop that looks how it stands
      @param {any} site @param {any} me @param {{ title: string, details?: string, agent: string, space?: string, steps: { title: string, details?: string, who?: string, due?: string, after?: number[] }[], follow?: string, asks?: string }} w */
  async function start(site, me, w) {
    const said = await names('DueDate', 'Loops', 'Skill'), tags = [], led = new Set(w.steps.flatMap(s => s.after || [])), to = s => (w.space ? { space: w.space } : { private: true, mine: !s.who }), at = { space: w.space || '', due: said.duedate || 'DueDate' };
    for (const i of orderOf(w.steps)) { const s = w.steps[i]; tags[i] = (await tasks.create(site, me, { text: stepText(s, { ...at, first: (s.after || []).map(a => tags[a]).filter(Boolean) }), ...to(s) })).hashtag; }
    const whole = await tasks.create(site, me, { text: stepText({ title: w.title, details: w.details, who: w.agent }, { ...at, first: tags.filter((t, i) => !led.has(i)) }), ...to({ who: w.agent }) });
    if (w.follow && await holds(me, 'MayStartLoops')) await publish(site, me, { text: loopText({ name: Sx('SayFollowUpUntilItIsDone8njm', "Follow up until it is done: {}", w.title), does: w.asks || '', when: w.follow, loops: said.loops || 'Loops', skill: said.skill || 'Skills', agent: w.agent, me: me.handle }) + '\n#' + whole.hashtag });
    log('member ' + me.id + ' began work of ' + w.steps.length + ' tasks: ' + whole.id); return whole;
  }
  return { waits, of, goOn, answered, decided, due, over, told, start, holders };
};
Object.assign(module.exports, { orderOf, stepText });
