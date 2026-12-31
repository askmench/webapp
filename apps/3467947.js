// App 3467947 on mench.com: All Agents (@AllAgents, born @AllAIAgents). All AI Agents: one page where a member sees every AI
// agent Mench lists, which they follow, which answer with their own key, which hold Mench as a connector, and how to connect
// each.
//
// An agent is connected in two ways, and Mench names both:
//   @PartialAccess   the agent comes to Mench: the member gives Mench a key of their own from the agent's maker (apps/3467924.js),
//                    and the agent answers the intents that reference it. It knows nothing of their chats elsewhere.
//   @FullAccess      Mench goes to the agent: the member adds this site's /mcp address inside the agent's own app
//                    (apps/7694841.mcp.js, apps/7694841.oauth.js). They talk to the agent there, where it knows them, and it reads and writes Mench
//                    as them. Each such connection is a key of the member's (server.js), so it is theirs to see and end.
//
// Nothing the page shows is written in the page. The agents are the entities under @AIApps. How to connect one is an intent: the newest
// intent by an administrator that references the agent and @PartialAccess or @FullAccess. Write an intent that references a new agent
// and @FullAccess, and the page shows it; edit the intent, and the page says the new words. Those intents answer one intent, so the
// feeds show one and not twelve. Which agent a connection belongs to is read from Mench too: @AgentReturns lists each agent
// with the addresses it sends a member back to.
'use strict';
const mench = require('../interactions');
const { IS, idsOf } = require('../born');
const { made } = require('../memory');
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const oauth = require('./7694841.oauth');

const MAY = require('../numbers')({ agents: 'AgentsAMemberConnects' });
const ROOT = 'ConnectAnAIAgent';                 // the intent the others answer; the connections a member may hold

// an AI app a member connects, as the Agents page and Connectors list them: see list()
const isAgent = a => !a.all && !a.every && !a.makes && !a.auto && !a.dflt && !a.batch && !a.team && !a.flow && !a.sandbox && !a.rank && !a.command && !a.beside;

module.exports = ({ pool, q, pub, ai, present, CARD, OPEN, LIMITS, mention, byWhom, keyList, scopes, log = () => {} }) => {
  const N = Number;
  // the entities this app stands on, by the handles they were born with, and what Mench says of where agents return
  const ground = () => made('what the Agents page stands on', async () => {
    const ids = await idsOf(q, ['AllAIAgents', 'PartialAccess', 'FullAccess', 'AgentReturns']);
    const rows = Object.keys(ids).length ? await mench.entities(q, { id: Object.values(ids) }, `id, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about`) : [];
    const of = h => { const r = rows.find(x => N(x.id) === ids[h]); return r ? { id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about.trim() } : null; };
    // an address is taken from Mench only where the site, or whoever may change any intent, wrote the link
    const returns = ids.agentreturns ? (await mench.links(q, { entity_in: ids.agentreturns, entity_type: pub.INCLUDE, alone: true, entity_creator: await byWhom(), if: `coalesce(l.value, '') <> ''` }, 'l.entity_out AS agent, l.value', listOrder.UNDER('l')))
      .map(r => ({ agent: N(r.agent), at: String(r.value).split(/\s+/).filter(x => /^https:\/\/[^\s]+$/.test(x)) })) : [];
    return { app: of('allaiagents'), partial: of('partialaccess'), full: of('fullaccess'), returns };
  });
  // which agent sends a member back to this address: its id, or 0
  const agentAt = (returns, back) => { const b = oauth.parseBack(back); if (!b || b.loop) return 0;
    const hit = returns.find(r => r.at.some(a => a.endsWith('/') ? b.shown.startsWith(a) : b.shown === a)); return hit ? hit.agent : 0; };
  async function agentOf(back) { const g = await ground(), id = agentAt(g.returns, back), app = id ? (await ai.apps()).find(a => a.id === id) : null; return app ? { handle: app.handle, name: app.name, cover: app.cover } : null; }

  // The intents that say how to connect these, each way: Map('agent:kind' → the intent, as a page shows it): the newest the site, or whoever may change any intent, wrote
  async function stepsFor(about, kinds) {
    const said = new Map(); if (!kinds.length || !about.length) return said;
    const rows = await q(`SELECT DISTINCT ON (a.entity_in, k.entity_in) a.entity_in AS agent, k.entity_in AS kind, ${CARD}
      FROM mench.active_links k JOIN mench.active_links a ON a.intent_in = k.intent_in AND a.entity_in = ANY($1) AND a.entity_type = $3 AND a.entity_out IS NULL AND a.intent_out IS NULL JOIN mench.active_intents p ON p.id = k.intent_in
      WHERE k.entity_in = ANY($2) AND k.entity_type = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND p.entity_creator = ANY($4) AND ${OPEN.replace('$L', '$5')}
      ORDER BY a.entity_in, k.entity_in, p.id DESC`, [about, kinds, mention, await byWhom(), LIMITS]);
    const cards = await present(rows); rows.forEach((r, i) => said.set(r.agent + ':' + r.kind, cards[i])); return said;
  }
  // what a member connected from an app outside Mench, each with the agent it belongs to by where it sends them back to
  const heldBy = async (me, g) => (me ? (await keyList(me)).keys.filter(k => k.via === 'agent') : []).map(k => ({ id: k.id, name: k.name, may: k.may, time: k.time, used: k.used, back: k.back, agent: agentAt(g.returns, k.returns) }));
  /* How Mench is brought into an app outside it, for Context Server: { apps: each AI model whose own app sends its member back to an address Mench knows, with the steps and what this
     member connected from there; other: the steps for any other app; loose: what was connected from those } */
  async function brings(me) {
    const g = await ground(); if (!g.full) return { apps: [], other: null, loose: [] };
    const from = new Set(g.returns.map(r => r.agent)), apps = (await ai.apps()).filter(a => isAgent(a) && from.has(a.id)), said = await stepsFor([...apps.map(a => a.id), ...(g.app ? [g.app.id] : [])], [g.full.id]), held = await heldBy(me, g), how = id => said.get(id + ':' + g.full.id) || null;
    return { apps: apps.filter(a => how(a.id)).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, steps: how(a.id), connections: held.filter(k => k.agent === a.id) })), other: g.app ? how(g.app.id) : null, loose: held.filter(k => !apps.some(a => a.id === k.agent)) };
  }

  // The AI models among the apps (apps/6287.js), each with how many connections this member has with it, both ways, and whether it stopped answering them
  async function tiles(me) {
    const g = await ground(), held = await heldBy(me, g);
    return Promise.all((await ai.apps()).filter(isAgent).map(async a => { const st = me ? await ai.stateOf(me, a.id) : {};
      return { id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: String(a.about || '').split('\n')[0], works: !!a.service, n: (st.connection ? 1 : 0) + held.filter(k => k.agent === a.id).length, bad: st.connection && st.last && !st.last.ok ? 1 : undefined }; }));
  }

  // The page: every agent with what this member has with it, and the intent that says how to connect it each way. `only`: one alone, by its handle.
  // An agent is an AI app: not a collection of them (@AllAIAgents, @Auto and the like), and not an AI command, which an
  // intent references beside an agent (@AIRanking, @DeepThinking and the rest of @AICommands).
  async function list(me, where, only = '') {
    const g = await ground(), every = (await ai.apps()).filter(isAgent), apps = every.filter(a => !only || a.handle.toLowerCase() === only.toLowerCase()), kinds = [g.partial, g.full].filter(Boolean).map(k => k.id);
    const said = await stepsFor([...apps.map(a => a.id), ...(g.app ? [g.app.id] : [])], kinds), how = (id, kind) => (kind && said.get(id + ':' + kind.id)) || null, held = await heldBy(me, g);
    const out = [];
    for (const a of apps) {
      const st = await ai.stateOf(me, a.id);
      out.push({ handle: a.handle, name: a.name, cover: a.cover, about: String(a.about || '').split('\n')[0], who: st.who || '', following: !!st.following,
        // the member's connection to it with a key of theirs, an entity they named: never the key
        key: { can: !!st.connectable, on: !!st.connected, version: st.version || undefined, conn: st.connection || undefined },
        // how its key last did, while this server runs: its latest answer, or the daily look at its models (apps/3467924.js)
        last: st.last ? { ok: !!st.last.ok, at: st.last.at || 0, error: st.last.ok ? '' : String(st.last.error || '') } : undefined,
        steps: { partial: how(a.id, g.partial), full: how(a.id, g.full) }, connections: held.filter(k => k.agent === a.id).map(({ agent, ...k }) => k) });
    }
    // the member's Default AI (apps/3895805.js): the connection that is it says so in Connectors, and any other can be made it there
    const dflt = me && ai.defaultOf ? await ai.defaultOf(me).catch(() => null) : null, [du] = dflt ? await mench.entities(q, { if: IS('u', "'defaultai'") }, 'handle, name', '', 1) : [];
    if (dflt && du) for (const o of out) if (o.key.on && o.handle === dflt.app.handle) o.default = { handle: du.handle, name: du.name || du.handle, model: dflt.version ? dflt.name : '' };
    return { ok: true, app: g.app, defaultAI: dflt && du ? { handle: du.handle, name: du.name || du.handle } : undefined, address: where + oauth.MCP, partial: g.partial, full: g.full, agents: out, other: g.app ? how(g.app.id, g.full) : null,
      connections: only ? [] : held.filter(k => !k.agent || !every.some(a => a.id === k.agent)).map(({ agent, ...k }) => k), most: MAY.agents, scopes: await scopes() };
  }

  return { agentOf, agentAt, list, tiles, brings, scopes };
};
require('../numbers').live(module.exports, { ROOT, get MOST() { return MAY.agents; }, isAgent });
