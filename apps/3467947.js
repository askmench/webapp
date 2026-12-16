// App 3467947 on mench.com: All Agents (@AllAgents, born @AllAIAgents), as it was named on 15 December 2026. Until then this file was agents.js.
// All AI Agents (Shervin, 8 December): one page where a member sees every AI agent the ledger lists, which they follow,
// which answer with their own key, which hold Mench as a connector, and how to connect each.
//
// An agent is connected in two ways, and the ledger names both:
//   @PartialAccess   the agent comes to Mench: the member gives Mench a key of their own from the agent's maker (ai.js),
//                    and the agent answers the posts that reference it. It knows nothing of their chats elsewhere.
//   @FullAccess      Mench goes to the agent: the member adds this site's /mcp address inside the agent's own app
//                    (mcp.js, oauth.js). They talk to the agent there, where it knows them, and it reads and writes Mench
//                    as them. Each such connection is a key of the member's (server.js), so it is theirs to see and end.
//
// Nothing the page shows is written in the page. The agents are the users under @AIApps. How to connect one is a post:
// the newest post by an administrator that references the agent and @PartialAccess or @FullAccess. Write a post that
// references a new agent and @FullAccess, and the page shows it; edit the post, and the page says the new words. The
// first of those posts are written here once, as @Shervin, as replies to one post, so the feeds show one post and not
// twelve. Which agent a connection belongs to is read from the ledger too: @AgentReturns lists each agent with the
// addresses it sends a member back to.
'use strict';
const { BORN, idsOf } = require('../born');
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const oauth = require('../oauth');

const ROOT = 'ConnectAnAIAgent', MOST = 20;                 // the post the others answer; the connections a member may hold
// the users this app needs, written once as @Shervin (registry.js): what they are born with, and nothing more
const SEED = [
  { handle: 'PartialAccess', name: 'Partial access', cover: 'far fa-key', under: [['AllAIAgents', 1]],
    bio: 'An AI agent connected to Mench with a key of your own from its maker. Reference the agent in a post and it answers in public, at your key\'s cost. It is shown that post and what on Mench bears on it. It is not shown your chats with it anywhere else, and what it remembers of you there does not come with it.' },
  { handle: 'FullAccess', name: 'Full access', cover: 'far fa-plug-circle-check', under: [['AllAIAgents', 2]],
    bio: 'Mench connected inside an AI agent. You talk to the agent in its own app, where it knows you from every chat you had with it, and it searches, reads and writes Mench as you. You choose whether it may read, or read and write, and you end it whenever you like.' },
  { handle: 'AgentReturns', name: 'Where an agent returns', cover: 'far fa-arrow-turn-down-left', under: [['FullAccess', 1]],
    bio: 'The addresses each AI agent sends a member back to once they allow it to connect. An agent is placed here with its addresses as the value of the link, a space between them; an address that ends in / stands for every address that begins with it. A connection that returns to one of them is shown as that agent\'s.' }
].map(w => ({ ...w, by: 'Shervin' }));
// Where the agents that take a connector send a member back to, read from each maker's own documentation in December
// 2026. The agents are known by their ids on the ledger, as ai.js knows them: one of them was born under another handle.
const CLAUDE = 3467909, CHATGPT = 42858, GROK = 3423948, GEMINI = 3455007;
const RETURNS = [[CLAUDE, 'https://claude.ai/api/mcp/auth_callback https://claude.com/api/mcp/auth_callback'],
  [CHATGPT, 'https://chatgpt.com/connector_platform_oauth_redirect https://chatgpt.com/connector/oauth/'],
  [GEMINI, 'https://oauth-redirect.googleusercontent.com/r/ https://oauth-redirect.googleusercontent.com/a/']];
const MODEL = { users: [], place: RETURNS.map(([agent, value], i) => ['AgentReturns', agent, i + 1, value]) };
const PLACE = [['RequireMemberApps', 'AllAIAgents', 'Shervin']];      // a page for members: a visitor is sent to sign in, and brought back
// What the app says of itself now that it is a page (Shervin, 8 December: it no longer asks for a post). Written where
// the ledger says nothing of it, or still says what it said of the app that asked for one ({} is its own handle).
const SAYS = 'Every AI agent on Mench in one place: which you follow, which answer with a key of your own, and how to bring Mench into each one, where it knows you. Referenced in a post, it has the latest version of every AI app you connected answer.';
const SAID = ['', 'Reference @{} in a post and the latest version of every AI app you connected answers. To connect one, follow it and enter your API key.'];

/* ---------- the posts that say how, as they are first written ---------- */
// a: the agent as the ledger names it today { handle, name }, w: the same for the two kinds of access and the app. Each
// post ends with the two users it is about, on lines of their own, and answers the first post.
// {app} is where the name of the app goes, as the ledger has it the day the posts are written.
const ADDRESS = 'paste the connector address that {app} shows you. On Mench\'s own site it is https://mench.com/mcp';
const ALLOW = who => 'sign in, choose whether ' + who + ' may read, or read and write, and allow it.';
const THEN = who => 'Then ask ' + who + ', in any chat, to search Mench, to read a post or a whole sequence, or to publish for you. What it writes on Mench is written as you.';
const FULL = who => 'This is full access. You talk to ' + who + ' in its own app, where it knows you from every chat you had with it, and Mench is one of the things it can reach.';
const END = who => 'To end it, press End beside the connection on {app}, or remove Mench in ' + who + '.';
const KNOWN = { [CLAUDE]: 'claude', [CHATGPT]: 'chatgpt', [GROK]: 'grok', [GEMINI]: 'geminiai' };      // an agent → whose steps below are its own
const HOW = {
  claude: a => ['Bring Mench into ' + a.name,
    '1. In Claude, open Customize, then Connectors, and choose Add custom connector.',
    '2. Name it Mench and ' + ADDRESS,
    '3. Press Connect. Claude sends you to Mench: ' + ALLOW('Claude'),
    THEN('Claude'), FULL('Claude'), 'On Claude\'s free plan one custom connector can be added. ' + END('Claude')],
  chatgpt: a => ['Bring Mench into ' + a.name,
    '1. In ChatGPT, open Plugins (chatgpt.com/plugins) and press the plus button to add a custom MCP server. If it is not offered, turn on Developer mode first, in the advanced settings of ChatGPT\'s apps.',
    '2. Name it Mench and ' + ADDRESS,
    '3. Choose OAuth as the way to sign in and create it. ChatGPT sends you to Mench: ' + ALLOW('ChatGPT'),
    THEN('ChatGPT'), FULL('ChatGPT'), 'Which of ChatGPT\'s plans can add a server of your own, and whether it may write through it, is for OpenAI to say: its help pages list it. ' + END('ChatGPT')],
  grok: a => ['Bring Mench into ' + a.name,
    '1. Open grok.com/connectors, press New Connector and choose Custom.',
    '2. Name it Mench, ' + ADDRESS,
    '3. Press Add Connector, then Connect. A window opens on Mench: ' + ALLOW('Grok') + ' Let your browser open that window if it asks.',
    THEN('Grok'), FULL('Grok'), END('Grok')],
  geminiai: a => ['Bring Mench into ' + a.name,
    '1. In the Gemini web app, open Settings, then Connected Apps, and under Custom apps add an app by the address of its MCP server.',
    '2. For that address, ' + ADDRESS,
    '3. Gemini sends you to Mench: ' + ALLOW('Gemini'),
    'Once it is connected in the web app, Gemini has it on your phone as well. ' + THEN('Gemini'), FULL('Gemini'),
    'For now Google offers custom apps to personal accounts of adults in the United States, in English, with Keep Activity on. ' + END('Gemini')],
  muse: a => [a.name + ' cannot hold Mench yet',
    'Meta AI, the app ' + a.name + ' lives in, takes no connectors of your own today, so full access is not possible there.',
    'Partial access works: give @' + a.handle + ' a key of your own and it answers the posts where you reference it.',
    'When Meta opens its app to connectors, the steps will be written here.']
};
const TAGS = { claude: 'Claude', chatgpt: 'ChatGPT', grok: 'Grok', geminiai: 'Gemini', muse: 'Muse', openrouter: 'OpenRouter', openaicompatible: 'OpenAICompatible' };
// A service whose list of models the ledger does not mirror (@OpenRouter, an app the ledger gives an address, a service
// of the member's own) answers with the model its member chooses; a service of one's own is connected by its address too.
const partial = (a, s) => [s.own ? 'Connect a service of your own as ' + a.name : 'Give ' + a.name + ' a key of your own',
  s.own ? '1. Have the https address of your service at hand, up to /v1, and a key for it. Any service that speaks OpenAI\'s Chat Completions will do: a model you host, a gateway, another maker.'
    : s.where ? '1. Open ' + s.where + ', sign in, and create an API key. Copy it.' : '1. Create an API key where ' + s.who + ' gives out its keys. Copy it.',
  '2. On Mench, open {app} and press Connect beside ' + a.name + '. Following @' + a.handle + ' anywhere on Mench opens the same window.',
  s.own ? '3. Type the address and paste the key. Mench tries them with your service once, then keeps them on the ledger as one private value: they are never shown again, to you included. An address inside a private network is not asked.'
    : '3. Paste the key. Mench tries it with ' + s.who + ' once, then keeps it on the ledger as a private value: it is never shown again, to you included.',
  s.open ? 'From then on, reference @' + a.handle + ' in a post and it replies in public, as the model that answered, at your key\'s cost. Open the connection again to choose which of the models your key can use answers. A model becomes a version on Mench the first time it answers: reference a version to choose that one.'
    : 'From then on, reference @' + a.handle + ' in a post and it replies in public, as the version of ' + a.name + ' that answered, at your key\'s cost. Reference one of its versions to choose that one.',
  'This is partial access. ' + a.name + ' is shown the post, its photos and videos, and the users and posts on Mench that bear on it. It is not shown your chats with ' + a.name + ' in its own app, and what it remembers of you there does not come with it.',
  'To end it, open the same window and remove the connection. Revoke the key with ' + s.who + ' as well if you no longer use it.'];
const OTHER = ['Bring Mench into any other agent',
  'Anything that speaks the Model Context Protocol can connect: an editor, a coding agent, an app of your own.',
  '1. Add a remote MCP server (Streamable HTTP) and ' + ADDRESS,
  '2. The agent is told to sign in and opens Mench in your browser: ' + ALLOW('it'),
  'An agent that takes a fixed header and no sign-in can use a key you make on the API page: it sends Authorization: Bearer and the key.',
  'Every connection is listed on {app}, and ended there.'];
const FIRST = w => ['Connect an AI agent to Mench',
  'There are two ways to use an AI agent with Mench, and you can use both.',
  'With partial access the agent comes to Mench. You give Mench a key of your own from the agent\'s maker, and the agent answers the posts where you reference it. It is shown that post and what on Mench bears on it, and nothing of your chats with it elsewhere.',
  'With full access Mench goes to the agent. You add Mench as a connector inside the agent\'s own app. You talk to the agent there, where it remembers every chat you had with it, and it searches, reads and writes Mench as you.',
  'The steps for each agent are in the replies to this post, and on the {app} page, which also shows which agents you follow and which are connected.',
  '@' + w.partial, '@' + w.full];
// Every post to write: [hashtag, the lines]. apps: the agents as ai.js reads them; w: the handles of today.
// an AI app a member connects, as the Agents page and Connectors list them: see list()
const isAgent = a => !a.all && !a.every && !a.makes && !a.auto && !a.dflt && !a.batch && !a.team && !a.flow && !a.sandbox && !a.rank && !a.command && !a.beside;
function posts(apps, w, mark = '+#') {
  // a post's hashtag is made from the handle its agent was born with, so a renamed agent is not written about twice
  const out = [[ROOT, FIRST(w)]], tail = (agent, kind) => ['@' + agent, '@' + kind, mark + ROOT], tag = a => TAGS[a.born] || String(a.born || a.handle).replace(/[^A-Za-z0-9]/g, '').replace(/^./, c => c.toUpperCase());
  for (const a of apps) {
    if (a.all || a.every || a.makes || a.auto || a.dflt || a.batch || a.team || a.flow || a.sandbox) continue;
    if (a.service) out.push(['GiveAKeyTo' + tag(a), [...partial(a, a.service), ...tail(a.handle, w.partial)]]);
    const how = HOW[KNOWN[a.id] || String(a.born || a.handle).toLowerCase()];
    if (how) out.push(['BringMenchInto' + tag(a), [...how(a), ...tail(a.handle, w.full)]]);
  }
  if (w.app) out.push(['BringMenchIntoAnyAgent', [...OTHER, ...tail(w.app, w.full)]]);
  return out.map(([hashtag, lines]) => ({ hashtag, text: lines.join('\n').replace(/\{app\}/g, w.name || 'All Agents') }));
}

module.exports = ({ pool, q, pub, ai, present, CARD, OPEN, LIMITS, mention, admins, keyList, scopes, pulse, log = () => {} }) => {
  const N = Number;
  let memo = { key: '', data: null };
  // the users this app stands on, by the handles they were born with, and what the ledger says of where agents return
  async function ground() {
    const key = await pulse();
    if (memo.data && memo.key === key) return memo.data;
    const ids = await idsOf(q, ['AllAIAgents', 'PartialAccess', 'FullAccess', 'AgentReturns']);
    const rows = Object.keys(ids).length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about FROM mench.users WHERE id = ANY($1)`, [Object.values(ids)]) : [];
    const of = h => { const r = rows.find(x => N(x.id) === ids[h]); return r ? { id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about.trim() } : null; };
    // an address is taken from the ledger only where an administrator wrote the link
    const returns = ids.agentreturns ? (await q(`SELECT l.user_out AS agent, l.value FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND l.creator = ANY($3) AND coalesce(l.value, '') <> '' ORDER BY ${ledgerOrder.UNDER('l')}`, [ids.agentreturns, pub.INCLUDE, admins()]))
      .map(r => ({ agent: N(r.agent), at: String(r.value).split(/\s+/).filter(x => /^https:\/\/[^\s]+$/.test(x)) })) : [];
    memo = { key, data: { app: of('allaiagents'), partial: of('partialaccess'), full: of('fullaccess'), returns } };
    return memo.data;
  }
  // which agent sends a member back to this address: its id, or 0
  const agentAt = (returns, back) => { const b = oauth.parseBack(back); if (!b || b.loop) return 0;
    const hit = returns.find(r => r.at.some(a => a.endsWith('/') ? b.shown.startsWith(a) : b.shown === a)); return hit ? hit.agent : 0; };
  async function agentOf(back) { const g = await ground(), id = agentAt(g.returns, back), app = id ? (await ai.apps()).find(a => a.id === id) : null; return app ? { handle: app.handle, name: app.name, cover: app.cover } : null; }

  // The page: every agent with what this member has with it, and the post that says how to connect it each way.
  // An agent is an AI app: not a collection of them (@AllAIAgents, @Auto and the like), and not an AI command, which a
  // post references beside an agent (@AIRanking, @DeepThinking and the rest of @AICommands).
  async function list(me, where) {
    const g = await ground(), apps = (await ai.apps()).filter(isAgent), kinds = [g.partial, g.full].filter(Boolean).map(k => k.id);
    const said = new Map();
    const about = [...apps.map(a => a.id), ...(g.app ? [g.app.id] : [])];
    if (kinds.length && about.length) {
      const rows = await q(`SELECT DISTINCT ON (a.user_in, k.user_in) a.user_in AS agent, k.user_in AS kind, ${CARD}
        FROM mench.links k JOIN mench.links a ON a.post_in = k.post_in AND a.user_in = ANY($1) AND a.type = $3 AND a.user_out IS NULL AND a.post_out IS NULL JOIN mench.posts p ON p.id = k.post_in
        WHERE k.user_in = ANY($2) AND k.type = $3 AND k.user_out IS NULL AND k.post_out IS NULL AND p.creator = ANY($4) AND ${OPEN.replace('$L', '$5')}
        ORDER BY a.user_in, k.user_in, p.id DESC`, [about, kinds, mention, admins(), LIMITS]);
      const cards = await present(rows);
      rows.forEach((r, i) => said.set(r.agent + ':' + r.kind, cards[i]));
    }
    const how = (id, kind) => (kind && said.get(id + ':' + kind.id)) || null;
    const mine = me ? (await keyList(me)).keys.filter(k => k.via === 'agent') : [];
    const held = mine.map(k => ({ id: k.id, name: k.name, may: k.may, time: k.time, used: k.used, back: k.back, agent: agentAt(g.returns, k.returns) }));
    const out = [];
    for (const a of apps) {
      const st = await ai.stateOf(me, a.id);
      out.push({ handle: a.handle, name: a.name, cover: a.cover, about: String(a.about || '').split('\n')[0], who: st.who || '', following: !!st.following,
        // the member's connection to it with a key of theirs, a user they named (Shervin, 10 December, 2:40 pm): never the key
        key: { can: !!st.connectable, on: !!st.connected, version: st.version || undefined, conn: st.connection || undefined },
        // how its key last did, while this server runs: its latest answer, or the daily look at its models (ai.js)
        last: st.last ? { ok: !!st.last.ok, at: st.last.at || 0, error: st.last.ok ? '' : String(st.last.error || '') } : undefined,
        steps: { partial: how(a.id, g.partial), full: how(a.id, g.full) }, connections: held.filter(k => k.agent === a.id).map(({ agent, ...k }) => k) });
    }
    // the member's Default AI (apps/3895805.js): the connection that is it says so in Connectors, and any other can be made it there
    const dflt = me && ai.defaultOf ? await ai.defaultOf(me).catch(() => null) : null, [du] = dflt ? await q(`SELECT handle, name FROM mench.users u WHERE ${BORN('u')} = 'defaultai' LIMIT 1`) : [];
    if (dflt && du) for (const o of out) if (o.key.on && o.handle === dflt.app.handle) o.default = { handle: du.handle, name: du.name || du.handle, model: dflt.version ? dflt.name : '' };
    return { ok: true, app: g.app, defaultAI: dflt && du ? { handle: du.handle, name: du.name || du.handle } : undefined, address: where + oauth.MCP, partial: g.partial, full: g.full, agents: out, other: g.app ? how(g.app.id, g.full) : null,
      connections: held.filter(k => !k.agent || !apps.some(a => a.id === k.agent)).map(({ agent, ...k }) => k), most: MOST, scopes: await scopes() };
  }

  // The posts that say how, written once: a hashtag the ledger ever held is not written again, so one that was edited
  // stays as it was edited and one that was removed stays removed. Written through the site's own publishing, as @Shervin.
  async function write(site, mark) {
    const g = await ground(), [by] = await q(`SELECT id, handle FROM mench.users u WHERE ${BORN('u')} = 'shervin' OR lower(u.handle) = 'shervin' ORDER BY (${BORN('u')} = 'shervin') DESC, u.id LIMIT 1`);      // asked for by Shervin, so written as him
    if (!g.app || !g.partial || !g.full || !by) return 0;
    const want = posts(await ai.apps(), { app: g.app.handle, name: g.app.name, partial: g.partial.handle, full: g.full.handle }, mark);
    const held = new Set((await q(`SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS tag FROM mench.chains c
      WHERE c.type = $2 AND c.post_in IS NOT NULL AND c.user_in IS NULL AND c.user_out IS NULL AND c.post_out IS NULL AND c.value IS NOT NULL AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = ANY($1)`, [want.map(p => p.hashtag.toLowerCase()), pub.POST])).map(r => r.tag));
    // the first post is the one the others answer: without it on the ledger (it was removed) none of them is written
    if (held.has(ROOT.toLowerCase()) && !(await q(`SELECT 1 FROM mench.posts WHERE lower(hashtag) = lower($1)`, [ROOT])).length) return 0;
    let made = 0;
    for (const p of want) {
      if (held.has(p.hashtag.toLowerCase())) continue;
      try { await pub.publish(pool, q, { site, me: { id: N(by.id), handle: by.handle, admin: true }, text: p.text, hashtag: p.hashtag }); made++; }
      catch (e) { log('#' + p.hashtag + ' was not written: ' + (e instanceof pub.Say ? e.message : e.message)); }
    }
    if (made) memo = { key: '', data: null };
    return made;
  }
  // The app as the ledger holds it, changed once to what it is now: it asks for nothing when it opens (it was listed
  // under one of the other entries of @AppInputs: that link is voided and it is placed under @InputsNothing), and it
  // says what the page is. Done only while the ledger has never listed it under @InputsNothing, so whatever is changed
  // there afterwards stands. Written as @Shervin, who asked for it.
  async function settle(site) {
    const named = async (run, h) => (await run(`SELECT id FROM mench.users u WHERE ${BORN('u')} = lower($1) OR lower(u.handle) = lower($1) ORDER BY (${BORN('u')} = lower($1)) DESC, u.id LIMIT 1`, [h]))[0];
    const g = await ground(), none = await named(q, 'InputsNothing'), inputs = await named(q, 'AppInputs'), by = await named(q, 'Shervin');
    if (!g.app || !none || !inputs || !by) return null;
    const EVER = `SELECT 1 FROM mench.chains c WHERE c.type = $3 AND c.user_in = $1 AND c.user_out = $2 AND c.post_in IS NULL AND c.post_out IS NULL LIMIT 1`;
    if ((await q(EVER, [none.id, g.app.id, pub.INCLUDE])).length) return null;
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows, done = { voided: 0, said: false };
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      if (!(await run(EVER, [none.id, g.app.id, pub.INCLUDE])).length) {
        const old = await run(`SELECT l.id FROM mench.links l WHERE l.user_out = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND l.user_in <> $3
          AND EXISTS (SELECT 1 FROM mench.links x WHERE x.user_in = $4 AND x.user_out = l.user_in AND x.type = $2 AND x.post_in IS NULL AND x.post_out IS NULL) ORDER BY l.id`, [g.app.id, pub.INCLUDE, none.id, inputs.id]);
        for (const l of old) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, by.id, pub.VOID, l.id]); done.voided++; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, by.id, pub.INCLUDE, none.id, g.app.id]);
        const [u] = await run(`SELECT id, version, handle, name, cover, bio FROM mench.users WHERE id = $1`, [g.app.id]), now = String(u.bio || '').trim();
        if (SAID.some(t => now === t.replace('{}', u.handle) || now === t.replace('{}', String(u.id)))) {
          await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [site.id, by.id, 12274, u.id, u.version, '@' + u.handle + '\n' + String(u.cover || '').replace(/\s*\n\s*/g, ' ').trim() + '\n' + String(u.name || '').replace(/\s*\n\s*/g, ' ').trim() + '\n' + SAYS]);
          done.said = true;
        }
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    memo = { key: '', data: null };
    return done;
  }
  return { ground, agentOf, agentAt, list, write, settle, scopes };
};
Object.assign(module.exports, { SEED, MODEL, PLACE, RETURNS, ROOT, MOST, SAYS, posts, isAgent });
