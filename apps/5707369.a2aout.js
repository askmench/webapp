// App 5707369 on mench.com: A2A Agent (@A2AAgent). Asking an agent. An intent its writer wrote, signed in on the site, that names an
// A2A agent they connected is sent to that agent, and what the agent answers is published under the intent in the connection's own
// name. apps/5707369.js knows how an agent is asked; apps/3900164.js keeps the connection; apps/3467924.js hands this file what every
// answer on this site goes through; this file is everything in between, and has no table of its own.
//
//   who            the member who made the connection, and nobody else, signed in on the site: never through an API
//                  key, an agent or a loop. The connection has to be allowed Read and write for its skills, which is
//                  how its member says it may be asked at all
//   what is sent   the words of the intent, as a reader reads them, without the mention of the agent. Nothing of the
//                  thread above it, and nothing the member keeps for their AI apps (instructions, memory, knowledge).
//                  Its member may choose for each agent that it is also told what the intent names, as far as a choice of
//                  @ContextDepth says (apps/3900164.js, toldOf): the entities it references and the intents it leads to, and of
//                  those only what everybody who reads the answer may read.
//                  The member's guardrails hold: an intent with a word they never send is not sent, nor is one to an agent
//                  whose share of what it names holds one, and what they mask is masked on the way out and put back in the answer
//   the answer     is an intent written by the connection's own entity, replying to the intent that asked, naming who asked,
//                  and keeping every limit of that intent. The agent's words are published as words: no @ or # in them
//                  references anything, so an agent can name nobody and write no link
//   a conversation a reply to an agent's answer goes to the same agent in the context the agent gave that answer, and
//                  to the same task when that task waits for more
//   the record     an intent on the list @A2AAsked (listed.js), written as the member, for the connection. While the
//                  agent works it sits at the intent that asked, its number 1, its value the task as the agent calls it.
//                  When the agent has answered it is written at the answer instead, its number 2 (or 5 when the agent
//                  asks for more). Beside it stand, each on a list of its own, the context the agent gave (@A2AContext)
//                  and with which masks it was sent (@A2AMasked). So a task outlives a restart: once a minute every
//                  waiting one is asked for again (waiting, lookAt), for a day at most
//   what it costs  no token of the member's and none of Mench's: no AI app is asked. What the agent itself spends is
//                  its maker's to say. An agent that did not answer is noted like an AI app that did not (@FailedAnswer)
'use strict';
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { PmsError } = require('./43017');
const guardRules = require('./5706500'), harness = require('./5705434');

const asked = () => Sx('SayAskedThroughAConnectionOfTheirOwn8xnd', "asked, through {a connection} of their own");      // what the line that names the asker says, on an agent's answer
const STATE = { waiting: 1, answered: 2, asks: 5 };
const BORN = { asked: 'a2aasked', context: 'a2acontext', masked: 'a2amasked', app: 'a2aagent' };
// how many agents one intent asks, how long a task may be waited for, how long a title is, and how soon a new task is looked at again
const MOST = Object.assign(require('../numbers')({ each: 'AgentsOneIntentAsks', day: ['HoursAnAgentMayWork', 3600000], title: 'CharactersInTheTitleOfAnAnswerOfAnAgent' }), { steps: [1000, 2000, 3000, 5000, 8000, 13000, 20000, 30000] });
const { INCLUDE, REPLY, MENTION, GRANT, LISTED_INTENT: LISTED } = require('../ids');
const N = Number;
const plainName = s => String(s || '').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);

// The words of an intent as they are sent to an agent: as a reader reads them, without the mention of the agent itself, and
// without a line that only references something (the reply to the answer it answers, an AI app named beside the agent).
function outgoing(said, handle) {
  const self = new RegExp('(^|[^A-Za-z0-9_])[-+!?:;.,|=_~^*]?@' + String(handle).replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])', 'gi');
  const first = new RegExp('^[ \\t]*[-+!?:;.,|=_~^*]?@' + String(handle).replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])[ \\t]*[,:]?[ \\t]*', 'i');      // "@Agent, find me…" is sent as "find me…"
  return String(said || '').replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(first, '').replace(self, '$1').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/, ''))
    .filter(l => !/^[ \t]*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]{1,60}[ \t]*(?:"[^"]*")?[ \t]*$/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
// An agent's words as an intent: a title and the rest. A first line short enough to be a title is one, without the marks of
// a heading. Otherwise the intent is titled by who answered, and the words follow whole.
function shapeOf(words, name) {
  const lines = String(words || '').replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/^[ \t]*#{1,6}[ \t]+/, '').replace(/[ \t]+$/, '')), i = lines.findIndex(l => l.trim());
  const first = i < 0 ? '' : lines[i].replace(/^[*_`>\s-]+|[*_`\s]+$/g, '').replace(/\s+/g, ' ').trim(), rest = i < 0 ? '' : lines.slice(i + 1).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return first && first.length <= MOST.title && rest ? { title: first, body: rest } : { title: Sx('SayAnswered6ay1', "{} answered", plainName(name)), body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}
// Why an agent did not answer, in the one word a failed answer is noted with (apps/3467924.js, AI Usage): its key, busy, empty, or an error.
const kindOf = e => (!(e instanceof PmsError) ? 'error' : e.kind === 'pair' || e.kind === 'refused' ? 'key' : e.kind === 'busy' ? 'busy' : 'error');

module.exports = ({ q, pool, pub, pms, idsOf, log = () => {}, now = Date.now, sleep = ms => new Promise(r => setTimeout(r, ms)), write, add, protocol, keepOf, standsNow, marks, guardOf, spacesFor, failedAt, mayAsk, openBody, told = async () => '' }) => {
  const Say = pub.Say;
  const settling = new Set(), polling = new Set();           // the answers being written right now (one is written once), and the waiting records this server is asking about itself
  const listsOf = async () => { const at = await idsOf(q, [BORN.asked, BORN.context, BORN.masked]); return at[BORN.asked] && at[BORN.context] && at[BORN.masked] ? { asked: at[BORN.asked], context: at[BORN.context], masked: at[BORN.masked] } : null; };
  // one record as its links say it: { asked: the task, context, masked }, at an intent, for a connection
  const linksOf = (at, conn, intent, state, got, mark) => Object.entries({ asked: got.id, context: got.context, masked: mark }).filter(([k, v]) => k === 'asked' || v).map(([k, v]) => ({ type: LISTED, entity_in: N(conn), entity_out: at[k], intent_out: N(intent), num: k === 'asked' ? state : undefined, value: v || undefined }));
  const beside = k => `(SELECT b.value FROM mench.active_links b WHERE b.entity_type = ${LISTED} AND b.entity_out = :${k} AND b.entity_in = l.entity_in AND b.intent_out = l.intent_out AND b.entity_creator = l.entity_creator ORDER BY b.id DESC LIMIT 1) AS ${k}`;
  const RECORD = `l.id, l.entity_in AS conn, l.intent_out AS intent, l.entity_creator AS member, l.num, l.value, ${beside('context')}, ${beside('masked')}, c.entity_domain AS domain, c.time`;
  const recordOf = r => ({ link: N(r.id), conn: N(r.conn), intent: N(r.intent), member: N(r.member), state: N(r.num), task: String(r.value || ''), context: String(r.context || ''), mark: String(r.masked || ''), site: N(r.domain), since: new Date(r.time).getTime() });
  // a record that waited is let go, with all that stands beside it. Nothing where it is gone already
  const letGo = async (run, site, me, rec) => { const at = await listsOf(); if (!at || !(await mench.links(run, { id: rec.link }, 'id')).length) return; await mench.takeBack(run, site.id, me.id, (await mench.links(run, { entity_type: LISTED, entity_out: Object.values(at), entity_in: rec.conn, intent_out: rec.intent, entity_creator: me.id }, 'id', 'id')).map(l => N(l.id))); };

  // The agents among these entities that this member connected: [{ conn, own, adapter, perm }]. Only a connection that member made.
  async function agentsAmong(me, ids) {
    if (!me || !me.id || !ids.length) return [];
    const app = (await idsOf(q, [BORN.app]))[BORN.app]; if (!app) return [];
    const rows = await q(`SELECT DISTINCT l.entity_out AS id FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out AND u.entity_creator = $4
      WHERE l.entity_in = $1 AND l.entity_out = ANY($2::bigint[]) AND l.entity_type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL LIMIT 12`, [app, ids, INCLUDE, me.id]);
    const out = [];
    for (const { id } of rows) {
      const r = await pms.reach(N(id)).catch(() => null), adapter = r ? pms.adapterOf(r.conn) : null;
      if (!r || N(r.conn.creator) !== N(me.id) || !adapter || !adapter.asked) continue;
      out.push({ conn: r.conn, own: r.own, adapter, perm: await pms.permOf(r.conn.id, adapter.asked) });
    }
    return out;
  }
  // The record an answer of this connection carries, when the member replies to it: the task and the context its agent gave.
  async function recordAt(me, connId, intents) {
    const at = await listsOf(); if (!at || !intents.length) return null;
    const [r] = await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: at.asked, entity_in: connId, intent_out: intents, entity_creator: me.id, num: [STATE.answered, STATE.asks], intent_in: mench.NONE, given: at }, RECORD, 'l.id + 0 DESC', 1);
    return r ? recordOf(r) : null;
  }
  // The words of an intent for one agent, as they would be sent now.
  const wordsFor = async (p, conn) => outgoing(pub.named(String(p.body || ''), await pub.lookup(q, [p.body], [])), conn.handle);

  // An intent was published. The agents it names, or whose answers it replies to, are asked: each in its own time, and
  // whoever published does not wait. Returns at once the handles that were sent it; `held` says who was not, and why;
  // `stopped` that a rule of the member's own kept it from being sent at all.
  async function wake(site, me, intent) {
    const out = []; out.held = [];
    if (!me || !me.id || me.viaKey || me.viaLoop) return out;      // asked by a person signed in on the site: never through an API key, an agent or a loop
    const t = await pub.types(q), kinds = (t.kinds.find(k => k.key === 'mentions') || { types: [] }).types.map(x => x.id);
    // an edited intent asks only the agents its edit added, as apps/3467924.js does (`intent.added`, publish.js); a new intent asks all it names
    const only = intent && intent.added ? { entities: (intent.added.entities || []).map(N), intents: (intent.added.intents || []).map(N) } : null;
    const refs = (await mench.links(q, { intent_in: intent.id, entity_in: mench.SOME, entity_type: kinds, entity_out: mench.NONE }, 'DISTINCT entity_in')).map(r => N(r.entity_in)).filter(id => !only || only.entities.includes(id));
    const above = (await mench.links(q, { with: { p: 'intent_out' }, intent_in: intent.id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE }, 'DISTINCT p.id, p.entity_creator AS creator')).filter(r => !only || only.intents.includes(N(r.id)));
    const ids = [...new Set([...refs, ...above.map(r => N(r.creator))])];
    if (!ids.length) return out;
    const agents = (await agentsAmong(me, ids)).slice(0, MOST.each);
    if (!agents.length) return out;
    const [p] = await mench.intents(q, { id: intent.id }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator');
    if (!p || N(p.creator) !== N(me.id)) return out;
    p.body = await openBody(p, me);                         // a limited intent is read only by those it is for
    if (p.body === null) return out;
    const hold = (a, why) => out.held.push({ handle: a.conn.handle, why });
    // Guardrails (apps/5706500.js): an intent that holds a word its writer never sends is sent to no agent either
    const g = await guardOf(me, await spacesFor(me, p.id)), said = pub.named(String(p.body || ''), await pub.lookup(q, [p.body], []));
    const word = g.set.never.length ? guardRules.holds(said, g.set.never) : '';
    if (word) {
      for (const a of agents) await failedAt(site, me, p.id, a.conn.id, a.conn.handle, g.born('never'));
      log('[a2a] nothing was sent for #' + p.hashtag + ': it holds a word member ' + me.id + ' never sends');
      out.stopped = { field: g.field('never'), word };
      return out;
    }
    const m = await marks(), keep = await keepOf(p.id, m);
    for (const a of agents) {
      if (a.perm !== 'write') { hold(a, Sx('SayItMayOnlyBeReadGiveItsSkillsReadAndWriteInCo7zxa', "it may only be read. Give its {skills} Read and write in {Connectors} to ask it")); continue; }
      if (keep === null) { hold(a, Sx('SayThisIntentCarriesALimitAnAnswerCouldNotKeep01hp', "this {intent} carries a limit an answer could not keep")); continue; }
      const words = outgoing(said, a.conn.handle);
      if (!words) { hold(a, Sx('SayTheIntentSaysNothingBesideItsName4fse', "the {intent} says nothing beside its name")); continue; }
      // what the intent names, as far as the member chose for this agent: nothing where they chose nothing
      let named = '';
      const level = await pms.toldOf(a.conn);
      if (level) {
        try { named = await told(me, p, { level, agents: agents.map(x => x.conn.id), never: g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null }); }
        catch (e) { log('[a2a] what #' + p.hashtag + ' names was not read for member ' + me.id + ': ' + String(e && e.message || e).slice(0, 200)); hold(a, Sx('SayWhatItNamesCouldNotBeReadSendItAgainInAMomen8088', "what it names could not be read. Send it again in a moment")); continue; }
        if (g.set.never.length && guardRules.holds(named, g.set.never)) { await failedAt(site, me, p.id, a.conn.id, a.conn.handle, g.born('never')); hold(a, Sx('SayWhatItNamesHoldsAWordYouNeverSend0c9q', "what it names holds a word you never send")); continue; }
      }
      const sending = named ? words + '\n\n' + Sx('SayWhatItNamesOnMench6h57', "What it names, on {Mench}:") + '\n\n' + named : words;
      if (!mayAsk(me)) { hold(a, Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl1z02', "that is a lot of questions in one hour. Try again a little later")); continue; }
      // a reply to an answer of this agent's goes on where that answer left off
      const prior = await recordAt(me, a.conn.id, above.filter(r => N(r.creator) === N(a.conn.id)).map(r => N(r.id)));
      const at = { messageId: 'mench-' + p.id + '-' + a.conn.id, contextId: prior ? prior.context : '', taskId: prior && prior.state === STATE.asks ? prior.task : '' };
      ask(site, me, p, a.conn, g.mask.out(sending), at, g.mask.mark()).catch(e => log('[a2a] asking @' + a.conn.handle + ' for #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)));
      out.push(a.conn.handle);
    }
    return out;
  }

  // An agent did not answer: noted at the intent like an AI app that did not, and its waiting record let go.
  async function fail(site, me, p, conn, kind, rec, why = '') {
    if (rec) await write(run => letGo(run, site, me, rec)).catch(() => {});
    await failedAt(site, me, p.id, conn.id, conn.handle, kind);
    log('[a2a] @' + conn.handle + ' did not answer #' + p.hashtag + ' for member ' + me.id + ' (' + kind + (why ? ': ' + String(why).slice(0, 200) : '') + ')');
    return 'dropped';
  }
  // One message, sent. What comes back at once is the answer, or a task: a task is noted before anything is waited
  // for, then asked about a few times, and after that once a minute by whoever looks (lookAt).
  async function ask(site, me, p, conn, sending, at, mark) {
    let client, got;
    try { client = await pms.clientFor(conn.id); got = await client.send(sending, at); }
    catch (e) { if (!(e instanceof PmsError) && !(e instanceof Say)) throw e; return fail(site, me, p, conn, kindOf(e), null, e.message + (e.said ? ' (' + e.said + ')' : '')); }
    if (got.over) return settle(site, me, p, conn, null, got, mark);
    if (!got.id) return fail(site, me, p, conn, 'error', null, 'a task with no id');
    const lists = await listsOf(); if (!lists) return fail(site, me, p, conn, 'error', null, 'this Mench is not ready');
    const [link] = await mench.writeAll(q, site.id, me.id, linksOf(lists, conn.id, p.id, STATE.waiting, got, mark));
    const rec = { link, conn: N(conn.id), intent: N(p.id), member: N(me.id), state: STATE.waiting, task: got.id, context: got.context, mark, since: now() };
    polling.add(rec.link);
    try {
      for (const ms of MOST.steps) {
        await sleep(ms);
        if (!(await mench.links(q, { id: rec.link }, 'id')).length) return '';      // settled meanwhile
        let t = null; try { t = await client.task(got.id); } catch (e) { if (e instanceof PmsError && e.kind === 'missing') return fail(site, me, p, conn, 'error', rec, e.message); t = null; }
        if (t && t.over) return settle(site, me, p, conn, rec, t, mark);
      }
    } finally { polling.delete(rec.link); }
    return '';
  }
  // An agent's answer, written: an intent of the connection's own, under the intent that asked. `rec`: the record that waited for it.
  async function settle(site, me, p, conn, rec, got, mark) {
    const key = conn.id + ':' + p.id;
    if (settling.has(key)) return '';
    settling.add(key);
    try {
      if (got.state === 'auth') return await fail(site, me, p, conn, 'key', rec, 'the agent asks for a sign-in');
      let words = got.state === 'input' ? [got.text, got.says].filter(Boolean).join('\n\n') : got.text || got.says;
      if (!String(words || '').trim()) return await fail(site, me, p, conn, got.state === 'completed' || got.state === 'input' ? 'empty' : 'error', rec, 'it ended ' + got.state + ' and said nothing');
      const list = await listsOf(), m = await marks(), stands = await standsNow(p, me, m), keep = stands.keep;      // the intent as it stands now: its limits, and its name (apps/3467924.js)
      if (keep === null || !list) return await fail(site, me, p, conn, 'error', rec, 'a limit an answer could not keep');
      // an answer written a moment ago by another turn of this (a restart between the intent and its record): the record follows it, and nothing is written twice
      let done = null;
      if (rec) { const [had] = await mench.links(q, { with: { p: 'intent_in', c: 'p.id' }, intent_out: p.id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.entity_creator': conn.id, 'c.time': { from: new Date(rec.since - 1000) } }, 'p.id, p.hashtag', 'p.id', 1); if (had) done = { id: N(had.id), hashtag: had.hashtag }; }
      if (!done) {
        // the member's masks, put back where the intent would be masked today as it was when it was sent
        const g = await guardOf(me, await spacesFor(me, p.id));
        if (g.mask.on) { g.mask.out(await wordsFor(p, conn)); if (String(mark || '') === g.mask.mark()) words = g.mask.back(words); }
        const name = conn.name || conn.handle;
        let { title, body } = shapeOf(words, name);
        const held = g.set.neverAnswer.length ? guardRules.holds(title + '\n' + body, g.set.neverAnswer) : '';
        if (held) { title = harness.heldTitle(name); body = harness.heldSays(held, g.field('neverAnswer')); log('[a2a] an answer of @' + conn.handle + ' to #' + p.hashtag + ' was held back for member ' + me.id + ': it holds a word they never want in one'); }
        // an agent's words are words: nothing in them references an entity or an intent
        const none = { marks: new Set(), settings: new Set(), intents: new Set(), answered: 0, reply: '' };
        const head = (await protocol(title, none, { left: 0 })).replace(/\n/g, ' '), text = await protocol(body, none, { left: 0 });
        const more = held ? '' : got.state === 'input' ? Sx('SayTheAgentAsksForMoreBeforeItGoesOnReplyToThis7je9', "The {agent} asks for more before it goes on. Reply to this {intent} to answer it.") : got.state === 'failed' || got.state === 'rejected' || got.state === 'canceled' ? Sx('SayTheAgentSaysItDidNotFinishThis7bc3', "The {agent} says it did not finish this.") : '';
        const limited = keep.length > 0, asker = (limited ? m.mark(GRANT) : m.mark(MENTION)) + me.handle + ' ' + asked();
        const full = [head, text, more, stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', asker, keep.join('\n')].filter(x => x && x.trim()).join('\n');
        const base = pub.intentTag(head + '\n' + text, head).base;
        for (let turn = 0; !done; turn++) {
          try { done = await pub.publish(pool, q, { site, me: { id: conn.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(q, base) }); }      // a limited answer is named at random, as a limited intent is
          catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
        }
      }
      // the record: let go where it waited, and written at the answer, where a reply to it finds the conversation
      await write(async run => {
        if (rec) await letGo(run, site, me, rec);
        if (got.id || got.context) await mench.writeAll(run, N(site.id), me.id, linksOf(list, conn.id, done.id, got.state === 'input' ? STATE.asks : STATE.answered, got, mark));
      });
      log('[a2a] @' + conn.handle + ' answered #' + p.hashtag + ' for member ' + me.id + ' (' + got.state + '), as #' + done.hashtag);      // who answered what, never what was said
      return 'answered';
    } finally { settling.delete(key); }
  }

  // The tasks agents are still working at, as Mench holds them: the waiting records, oldest first.
  async function waiting() {
    const at = await listsOf(); if (!at) return [];
    return (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: at.asked, num: STATE.waiting, entity_in: mench.SOME, intent_out: mench.SOME, intent_in: mench.NONE, given: at }, RECORD, 'l.id', 200)).map(recordOf).filter(r => r.task);
  }
  // One waiting task looked at: 'answered', 'dropped', or '' while its agent still works. `me`: the member who asked.
  async function lookAt(site, me, run) {
    if (polling.has(run.link) || settling.has(run.conn + ':' + run.intent)) return '';      // this server is asking about it itself right now
    const r = await pms.reach(run.conn).catch(() => null), [p] = await mench.intents(q, { id: run.intent }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator');
    const late = now() - run.since > MOST.day;
    if (!p || N(p.creator) !== N(me.id)) return fail(site, me, { id: run.intent, hashtag: p ? p.hashtag : String(run.intent) }, { id: run.conn, handle: r ? r.conn.handle : '-' }, 'error', run, 'its intent is gone');
    if (!r || N(r.conn.creator) !== N(me.id)) return fail(site, me, p, { id: run.conn, handle: '-' }, 'error', run, 'its connection is gone');
    let t = null;
    try { t = await (await pms.clientFor(run.conn)).task(run.task); }
    catch (e) {
      if (!(e instanceof PmsError) && !(e instanceof Say)) throw e;
      if (late || (e instanceof PmsError && ['missing', 'pair', 'refused'].includes(e.kind))) return fail(site, me, p, r.conn, kindOf(e), run, e.message);
      return '';
    }
    if (!t.over) return late ? fail(site, me, p, r.conn, 'error', run, 'no answer within a day') : '';
    p.body = await openBody(p, me);
    if (p.body === null) return fail(site, me, p, r.conn, 'error', run, 'its intent can no longer be read');
    return settle(site, me, p, r.conn, run, t, run.mark);
  }
  return { wake, waiting, lookAt, agentsAmong };
};
module.exports.BORN = BORN;
module.exports.STATE = STATE;
module.exports.asked = asked;
module.exports.outgoing = outgoing;
module.exports.shapeOf = shapeOf;
module.exports.MOST = MOST;
