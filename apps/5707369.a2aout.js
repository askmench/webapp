// App 5707369 on mench.com: A2A Agent (@A2AAgent), as it was named on 15 December 2026. Until then this file was a2aout.js.
// Asking an agent (Shervin, 10 December 2026: "A2A agent cards"). A post its writer wrote, signed in on the site, that
// names an A2A agent they connected is sent to that agent, and what the agent answers is published under the post in the
// connection's own name. apps/5707369.js knows how an agent is asked; apps/3900164.js keeps the connection; ai.js hands this file
// what every answer on this site goes through; this file is everything in between, and has no table of its own.
//
//   who            the member who made the connection, and nobody else, signed in on the site: never through an API
//                  key, an agent or a loop. The connection has to be allowed Read and write for its skills, which is
//                  how its member says it may be asked at all
//   what is sent   the words of the post, as a reader reads them, without the mention of the agent. Nothing of the
//                  thread above it, and nothing the member keeps for their AI apps (instructions, memory, knowledge).
//                  The member's guardrails hold: a post with a word they never send is not sent, and what they mask
//                  is masked on the way out and put back in the answer
//   the answer     is a post written by the connection's own user, replying to the post that asked, naming who asked,
//                  and keeping every limit of that post. The agent's words are published as words: no @ or # in them
//                  references anything, so an agent can name nobody and write no link
//   a conversation a reply to an agent's answer goes to the same agent in the context the agent gave that answer, and
//                  to the same task when that task waits for more
//   the record     a link of the hidden type @A2AAsked, written as the member: the connection at a post. While the
//                  agent works it sits at the post that asked, its number 1, its value the agent's task and context.
//                  When the agent has answered it is written at the answer instead, its number 2 (or 5 when the agent
//                  asks for more). So a task outlives a restart: once a minute every waiting one is asked for again
//                  (waiting, lookAt), for a day at most
//   what it costs  no token of the member's and none of Mench's: no AI app is asked. What the agent itself spends is
//                  its maker's to say. An agent that did not answer is noted like an AI app that did not (@FailedAnswer)
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const { PmsError } = require('./43017');
const guardRules = require('../guard'), harness = require('../harness');

const ASKED = 'asked, through a connection of their own';   // what the line that names the asker says, on an agent's answer
const STATE = { waiting: 1, answered: 2, asks: 5 };
const RECORD = { handle: 'A2AAsked', name: 'A2A Asked', cover: 'far fa-handshake-simple', under: [['Views'], ['HiddenTransaction']],
  bio: 'One message this site sent an agent a member connected, by the Agent2Agent (A2A) protocol: a link from the connection at a post, written as the member who asked. While the agent works it sits at the post that asked, numbered 1. Once the agent has answered it sits at the answer, numbered 2, or 5 when the agent asks for more. Its value is the task and the context the agent gave. One of the hidden types.' };
const BORN = { asked: 'a2aasked', app: 'a2aagent' };
// how many agents one post asks, how long a task may be waited for, how long a title is, and how soon a new task is looked at again
const MOST = { each: 3, day: 24 * 3600000, title: 110, steps: [1000, 2000, 3000, 5000, 8000, 13000, 20000, 30000] };
const INCLUDE = 4230, REPLY = 31834, MENTION = 31835, GRANT = 3453361, VOID = 44395, N = Number;
const plainName = s => String(s || '').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);

// The words of a post as they are sent to an agent: as a reader reads them, without the mention of the agent itself, and
// without a line that only references something (the reply to the answer it answers, an AI app named beside the agent).
function outgoing(said, handle) {
  const self = new RegExp('(^|[^A-Za-z0-9_])[-+!?:;.,|=_~^*]?@' + String(handle).replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])', 'gi');
  const first = new RegExp('^[ \\t]*[-+!?:;.,|=_~^*]?@' + String(handle).replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])[ \\t]*[,:]?[ \\t]*', 'i');      // "@Agent, find me…" is sent as "find me…"
  return String(said || '').replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(first, '').replace(self, '$1').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/, ''))
    .filter(l => !/^[ \t]*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]{1,60}[ \t]*$/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
// An agent's words as a post: a title and the rest. A first line short enough to be a title is one, without the marks of
// a heading. Otherwise the post is titled by who answered, and the words follow whole.
function shapeOf(words, name) {
  const lines = String(words || '').replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/^[ \t]*#{1,6}[ \t]+/, '').replace(/[ \t]+$/, '')), i = lines.findIndex(l => l.trim());
  const first = i < 0 ? '' : lines[i].replace(/^[*_`>\s-]+|[*_`\s]+$/g, '').replace(/\s+/g, ' ').trim(), rest = i < 0 ? '' : lines.slice(i + 1).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return first && first.length <= MOST.title && rest ? { title: first, body: rest } : { title: Sx('SayAnswered6ay1', "{} answered", plainName(name)), body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}
// Why an agent did not answer, in the one word a failed answer is noted with (ai.js, AI Usage): its key, busy, empty, or an error.
const kindOf = e => (!(e instanceof PmsError) ? 'error' : e.kind === 'pair' || e.kind === 'refused' ? 'key' : e.kind === 'busy' ? 'busy' : 'error');

module.exports = ({ q, pool, pub, pms, idsOf, log = () => {}, now = Date.now, sleep = ms => new Promise(r => setTimeout(r, ms)), write, add, protocol, keepOf, standsNow, marks, guardOf, spacesFor, failedAt, mayAsk, openBody }) => {
  const Say = pub.Say;
  const settling = new Set(), polling = new Set();           // the answers being written right now (one is written once), and the waiting records this server is asking about itself
  const typeOf = async () => (await idsOf(q, [BORN.asked]))[BORN.asked] || 0;
  const valueOf = (got, mark) => [got.id || '', got.context || '', mark || ''].join('\n');
  const recordOf = r => { const [task = '', context = '', mark = ''] = String(r.value || '').split('\n'); return { link: N(r.id), conn: N(r.conn), post: N(r.post), member: N(r.member), state: N(r.num), task, context, mark, site: N(r.domain), since: new Date(r.time).getTime() }; };

  // The agents among these users that this member connected: [{ conn, own, adapter, perm }]. Only a connection that member made.
  async function agentsAmong(me, ids) {
    if (!me || !me.id || !ids.length) return [];
    const app = (await idsOf(q, [BORN.app]))[BORN.app]; if (!app) return [];
    const rows = await q(`SELECT DISTINCT l.user_out AS id FROM mench.links l JOIN mench.users u ON u.id = l.user_out AND u.creator = $4
      WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL LIMIT 12`, [app, ids, INCLUDE, me.id]);
    const out = [];
    for (const { id } of rows) {
      const r = await pms.reach(N(id)).catch(() => null), adapter = r ? pms.adapterOf(r.conn) : null;
      if (!r || N(r.conn.creator) !== N(me.id) || !adapter || !adapter.asked) continue;
      out.push({ conn: r.conn, own: r.own, adapter, perm: await pms.permOf(r.conn.id, adapter.asked) });
    }
    return out;
  }
  // The record an answer of this connection carries, when the member replies to it: the task and the context its agent gave.
  async function recordAt(me, connId, posts) {
    const type = await typeOf(); if (!type || !posts.length) return null;
    const [r] = await q(`SELECT l.id, l.user_in AS conn, l.post_out AS post, l.creator AS member, l.num, l.value, c.domain, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.user_in = $2 AND l.post_out = ANY($3::bigint[]) AND l.creator = $4 AND l.num = ANY($5) AND l.post_in IS NULL AND l.user_out IS NULL ORDER BY l.id DESC LIMIT 1`, [type, connId, posts, me.id, [STATE.answered, STATE.asks]]);
    return r ? recordOf(r) : null;
  }
  // The words of a post for one agent, as they would be sent now.
  const wordsFor = async (p, conn) => outgoing(pub.named(String(p.body || ''), await pub.lookup(q, [p.body], [])), conn.handle);

  // A post was published. The agents it names, or whose answers it replies to, are asked: each in its own time, and
  // whoever published does not wait. Returns at once the handles that were sent it; `held` says who was not, and why;
  // `stopped` that a rule of the member's own kept it from being sent at all.
  async function wake(site, me, post) {
    const out = []; out.held = [];
    if (!me || !me.id || me.viaKey || me.viaLoop) return out;      // asked by a person signed in on the site: never through an API key, an agent or a loop
    const t = await pub.types(q), kinds = (t.kinds.find(k => k.key === 'mentions') || { types: [] }).types.map(x => x.id);
    // an edited post asks only the agents its edit added, as ai.js does (`post.added`, publish.js); a new post asks all it names
    const only = post && post.added ? { users: (post.added.users || []).map(N), posts: (post.added.posts || []).map(N) } : null;
    const refs = (await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND type = ANY($2) AND user_out IS NULL`, [post.id, kinds])).map(r => N(r.user_in)).filter(id => !only || only.users.includes(id));
    const above = (await q(`SELECT DISTINCT o.id, o.creator FROM mench.links l JOIN mench.posts o ON o.id = l.post_out WHERE l.post_in = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL`, [post.id, REPLY])).filter(r => !only || only.posts.includes(N(r.id)));
    const ids = [...new Set([...refs, ...above.map(r => N(r.creator))])];
    if (!ids.length) return out;
    const agents = (await agentsAmong(me, ids)).slice(0, MOST.each);
    if (!agents.length) return out;
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.posts p WHERE p.id = $1`, [post.id]);
    if (!p || N(p.creator) !== N(me.id)) return out;
    p.body = await openBody(p, me);                         // a limited post is read only by those it is for
    if (p.body === null) return out;
    const hold = (a, why) => out.held.push({ handle: a.conn.handle, why });
    // Guardrails (guard.js): a post that holds a word its writer never sends is sent to no agent either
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
      if (a.perm !== 'write') { hold(a, Sx('SayItMayOnlyBeReadGiveItsSkillsReadAndWriteInCo7zxa', "it may only be read. Give its skills Read and write in Connectors to ask it")); continue; }
      if (keep === null) { hold(a, Sx('SayThisPostCarriesALimitAnAnswerCouldNotKeep6nrk', "this post carries a limit an answer could not keep")); continue; }
      const words = outgoing(said, a.conn.handle);
      if (!words) { hold(a, Sx('SayThePostSaysNothingBesideItsName6dnv', "the post says nothing beside its name")); continue; }
      if (!mayAsk(me)) { hold(a, Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl1z02', "that is a lot of questions in one hour. Try again a little later")); continue; }
      // a reply to an answer of this agent's goes on where that answer left off
      const prior = await recordAt(me, a.conn.id, above.filter(r => N(r.creator) === N(a.conn.id)).map(r => N(r.id)));
      const at = { messageId: 'mench-' + p.id + '-' + a.conn.id, contextId: prior ? prior.context : '', taskId: prior && prior.state === STATE.asks ? prior.task : '' };
      ask(site, me, p, a.conn, g.mask.out(words), at, g.mask.mark()).catch(e => log('[a2a] asking @' + a.conn.handle + ' for #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)));
      out.push(a.conn.handle);
    }
    return out;
  }

  // An agent did not answer: noted at the post like an AI app that did not, and its waiting record let go.
  async function fail(site, me, p, conn, kind, rec, why = '') {
    if (rec) await write(async run => { const [still] = await run(`SELECT id FROM mench.links WHERE id = $1`, [rec.link]); if (still) await add(run, site, me.id, VOID, { voids: rec.link }); }).catch(() => {});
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
    const type = await typeOf(); if (!type) return fail(site, me, p, conn, 'error', null, 'this ledger is not ready');
    const [row] = await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7) AS id`, [site.id, me.id, type, conn.id, p.id, STATE.waiting, valueOf(got, mark)]);
    const rec = { link: N(row.id), conn: N(conn.id), post: N(p.id), member: N(me.id), state: STATE.waiting, task: got.id, context: got.context, mark, since: now() };
    polling.add(rec.link);
    try {
      for (const ms of MOST.steps) {
        await sleep(ms);
        if (!(await q(`SELECT id FROM mench.links WHERE id = $1`, [rec.link])).length) return '';      // settled meanwhile
        let t = null; try { t = await client.task(got.id); } catch (e) { if (e instanceof PmsError && e.kind === 'missing') return fail(site, me, p, conn, 'error', rec, e.message); t = null; }
        if (t && t.over) return settle(site, me, p, conn, rec, t, mark);
      }
    } finally { polling.delete(rec.link); }
    return '';
  }
  // An agent's answer, written: a post of the connection's own, under the post that asked. `rec`: the record that waited for it.
  async function settle(site, me, p, conn, rec, got, mark) {
    const key = conn.id + ':' + p.id;
    if (settling.has(key)) return '';
    settling.add(key);
    try {
      if (got.state === 'auth') return await fail(site, me, p, conn, 'key', rec, 'the agent asks for a sign-in');
      let words = got.state === 'input' ? [got.text, got.says].filter(Boolean).join('\n\n') : got.text || got.says;
      if (!String(words || '').trim()) return await fail(site, me, p, conn, got.state === 'completed' || got.state === 'input' ? 'empty' : 'error', rec, 'it ended ' + got.state + ' and said nothing');
      const type = await typeOf(), m = await marks(), stands = await standsNow(p, me, m), keep = stands.keep;      // the note as it stands now: its limits, and its name (ai.js)
      if (keep === null || !type) return await fail(site, me, p, conn, 'error', rec, 'a limit an answer could not keep');
      // an answer written a moment ago by another turn of this (a restart between the post and its record): the record follows it, and nothing is written twice
      let done = null;
      if (rec) { const [had] = await q(`SELECT a.id, a.hashtag FROM mench.links l JOIN mench.posts a ON a.id = l.post_in JOIN mench.chains c ON c.id = a.id WHERE l.post_out = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND a.creator = $3 AND c.time >= $4 ORDER BY a.id LIMIT 1`, [p.id, REPLY, conn.id, new Date(rec.since - 1000)]); if (had) done = { id: N(had.id), hashtag: had.hashtag }; }
      if (!done) {
        // the member's masks, put back where the post would be masked today as it was when it was sent
        const g = await guardOf(me, await spacesFor(me, p.id));
        if (g.mask.on) { g.mask.out(await wordsFor(p, conn)); if (String(mark || '') === g.mask.mark()) words = g.mask.back(words); }
        const name = conn.name || conn.handle;
        let { title, body } = shapeOf(words, name);
        const held = g.set.neverAnswer.length ? guardRules.holds(title + '\n' + body, g.set.neverAnswer) : '';
        if (held) { title = harness.heldTitle(name); body = harness.heldSays(held, g.field('neverAnswer')); log('[a2a] an answer of @' + conn.handle + ' to #' + p.hashtag + ' was held back for member ' + me.id + ': it holds a word they never want in one'); }
        // an agent's words are words: nothing in them references a user or a post
        const none = { marks: new Set(), settings: new Set(), posts: new Set(), answered: 0, reply: '' };
        const head = (await protocol(title, none, { left: 0 })).replace(/\n/g, ' '), text = await protocol(body, none, { left: 0 });
        const more = held ? '' : got.state === 'input' ? Sx('SayTheAgentAsksForMoreBeforeItGoesOnReplyToThis53mg', "The agent asks for more before it goes on. Reply to this post to answer it.") : got.state === 'failed' || got.state === 'rejected' || got.state === 'canceled' ? Sx('SayTheAgentSaysItDidNotFinishThis7bc3', "The agent says it did not finish this.") : '';
        const limited = keep.length > 0, asker = (limited ? m.mark(GRANT) : m.mark(MENTION)) + me.handle + ' ' + ASKED;
        const full = [head, text, more, stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', asker, keep.join('\n')].filter(x => x && x.trim()).join('\n');
        const base = pub.intentTag(head + '\n' + text, head).base;
        for (let turn = 0; !done; turn++) {
          try { done = await pub.publish(pool, q, { site, me: { id: conn.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(q, base) }); }      // a limited answer is named at random, as a limited post is
          catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
        }
      }
      // the record: let go where it waited, and written at the answer, where a reply to it finds the conversation
      await write(async run => {
        if (rec) { const [still] = await run(`SELECT id FROM mench.links WHERE id = $1`, [rec.link]); if (still) await add(run, site, me.id, VOID, { voids: rec.link }); }
        if (got.id || got.context) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7)`, [N(site.id), me.id, type, conn.id, N(done.id), got.state === 'input' ? STATE.asks : STATE.answered, valueOf(got, mark)]);
      });
      log('[a2a] @' + conn.handle + ' answered #' + p.hashtag + ' for member ' + me.id + ' (' + got.state + '), as #' + done.hashtag);      // who answered what, never what was said
      return 'answered';
    } finally { settling.delete(key); }
  }

  // The tasks agents are still working at, as the ledger holds them: the waiting records, oldest first.
  async function waiting() {
    const type = await typeOf(); if (!type) return [];
    return (await q(`SELECT l.id, l.user_in AS conn, l.post_out AS post, l.creator AS member, l.num, l.value, c.domain, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.num = $2 AND l.user_in IS NOT NULL AND l.post_out IS NOT NULL AND l.post_in IS NULL AND l.user_out IS NULL ORDER BY l.id LIMIT 200`, [type, STATE.waiting])).map(recordOf).filter(r => r.task);
  }
  // One waiting task looked at: 'answered', 'dropped', or '' while its agent still works. `me`: the member who asked.
  async function lookAt(site, me, run) {
    if (polling.has(run.link) || settling.has(run.conn + ':' + run.post)) return '';      // this server is asking about it itself right now
    const r = await pms.reach(run.conn).catch(() => null), [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.posts p WHERE p.id = $1`, [run.post]);
    const late = now() - run.since > MOST.day;
    if (!p || N(p.creator) !== N(me.id)) return fail(site, me, { id: run.post, hashtag: p ? p.hashtag : String(run.post) }, { id: run.conn, handle: r ? r.conn.handle : '-' }, 'error', run, 'its post is gone');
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
    if (p.body === null) return fail(site, me, p, r.conn, 'error', run, 'its post can no longer be read');
    return settle(site, me, p, r.conn, run, t, run.mark);
  }
  return { wake, waiting, lookAt, agentsAmong };
};
module.exports.RECORD = RECORD;
module.exports.BORN = BORN;
module.exports.STATE = STATE;
module.exports.ASKED = ASKED;
module.exports.outgoing = outgoing;
module.exports.shapeOf = shapeOf;
module.exports.MOST = MOST;
