// App 7694826 on mench.com: Custom Agents (@CustomAgents), with Agent Notebooks (@AgentNotebooks).
// What Mench is, in full: https://mench.com/about
//
// Shervin, 15 December 2026, 8:59 am: "context across different models that can be chosen by the user instantly, swapped,
// and changed". He chose both from a list the same morning ("An agent is a user you create: a model, its instructions,
// skills, knowledge ... Reference it anywhere" and "Each agent ... keeps notes between runs and starts the next run from
// them. You can read, edit or clear them") and greenlit building them on 16 December.
//
// Kept wholly on the ledger:
//
//   @CustomAgents      the app, and the list: an agent is a user its member made, placed under it by them
//   an agent           a user: its name, its picture, and what it is for (its description, told to the model as its role)
//   @AgentModel        a hidden type of link: from an agent to the AI app, or the one version of it, that answers as it.
//                      With none, its maker's Default AI answers (apps/3895805.js)
//   its context        the posts of its maker that mention @AIInstructions, @AISkills, @AIMemory or @AIKnowledge and name
//                      the agent. They are told when the agent answers, and to no other answer (brief.js)
//   @AgentNotebooks    a hidden type of link: from an agent to its maker, its number the post that holds the agent's
//                      notebook (none yet: no number). While it stands the agent keeps a notebook; voided, it keeps none
//
// A post that references an agent of its writer's is answered by the agent's model, as the agent: told its role, its
// context and its notebook. A reply to an answer written as an agent is answered as that agent again. The answer is
// written by the exact version that answered, as every answer is, and names the agent on a line of its own.
//
// The notebook spends no question of its own: the answer's own JSON carries the notebook as it should stand after it
// (ai.js), which is kept as a post by the version that wrote it, limited to the agent's maker. Their own words, written
// in the app, stand as the notebook until the agent's next answer rewrites it.
//
// Not built yet, and said so on the page: the connections an agent may use, a limit of its own, sharing one with a project.
'use strict';
const Sx = require('../say');
const N = Number, INCLUDE = 4230;

const MODEL = { handle: 'AgentModel', name: 'Agent Model', cover: 'far fa-microchip', under: [['Follows'], ['HiddenTransaction']],
  bio: 'The model that answers as a custom agent: a link from the agent to an AI app its maker connected, or to one version of it. With none, the maker\'s Default AI answers. One of the hidden types.' };
const BORN = { list: 'customagents', model: 'agentmodel', notebooks: 'agentnotebooks', building: 'contextbeingbuilt' };
// written once, as @Shervin: the type, and the two users context management wrote already placed where they belong (the
// list among the apps; the notebooks among the hidden types of link)
const SPEC = { users: [{ ...MODEL }],
  place: [['apps', 'CustomAgents', null, null], ['InputsNothing', 'CustomAgents', null, null], ['RequireMemberApps', 'CustomAgents', null, null],
    ['Follows', 'AgentNotebooks', null, null], ['HiddenTransaction', 'AgentNotebooks', null, null]] };
// what the two users say of themselves once they are built: [handle, as it read, as it reads] (registry.reword: only where the ledger still says the first)
const REWORD = [
  ['CustomAgents', 'An agent is a user you create: its model, its instructions, skills and knowledge, the connections it may use, and its limits. Reference it in a post, a loop or a workflow step, and share it with a project.',
    'An agent is a user you create: a name, what it is for, and the model that answers as it. Its instructions, skills, memory and knowledge are the posts of yours that name it. Reference it in a post or a loop and its model answers as the agent, told all of that.'],
  ['AgentNotebooks', 'Each agent and each loop keeps notes between runs: what it did, what it learned, what is pending. The next run starts from them. You can read, edit or clear them.',
    'An agent can keep a notebook between runs: what it did, what it learned, what is pending. Each answer it writes starts from the notebook and hands it back as it should stand. You can read, rewrite or clear it, and a loop that references the agent uses the same one.']];
const MOST = { agents: 40, name: 60, about: 1200, notebook: 1500, told: 1800 };

/* What the model is told when it answers as an agent, before the post (pure). notebook: { on, text } */
function roleText(agent, notebook) {
  const who = 'You answer as the agent @' + agent.handle + ' (' + agent.name + '), which @' + agent.maker + ' made.' + (String(agent.about || '').trim() ? ' What it is for:\n' + String(agent.about).trim().slice(0, MOST.about) : '');
  if (!notebook || !notebook.on) return who;
  return who + '\n\nIts notebook, kept between its answers (what it did, what it learned, what is pending):\n' + (String(notebook.text || '').trim().slice(0, MOST.told) || '(empty: this is its first entry)')
    + '\n\nIn your JSON object add one more field, "notebook": the whole notebook as it should stand after this answer, in plain lines, at most ' + MOST.notebook + ' characters. Keep what still matters, add what you did and learned here and what is pending, and drop what is done with.';
}
// the notebook a model handed back, as it is kept: plain lines, cut at the most. '' where it handed back nothing usable
const noteOf = said => { const t = String(said ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(); return t.length > MOST.notebook ? t.slice(0, MOST.notebook).replace(/\s+\S*$/, '') + ' …' : t; };
// a name a member typed for an agent: one line, no marks of the protocol
const nameOf = typed => String(typed ?? '').replace(/[\r\n@#]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MOST.name);

/* The part that reads and writes the ledger, handed what it needs from ai.js:
     q, idsOf, write, add, freeHandle   the ledger
     features                           apps/3895805.js: resolve(me, chosen), choiceId(me, handle), choices(me)
     readAs(row, me)                    a post's words as this member may read them, or null
     keep(site, me, { ... })            ai.js, kept: what a model wrote, kept as a post by that version
     forAlone(me)                       the line that limits a post to one member
     publish(site, me, text)            a post of the member's own
     USER, VOID, Say, Refuse */
const agentsOf = ({ q, idsOf, write, add, freeHandle, features, readAs, keep, forAlone, publish, kindIds = async () => [], USER = 12274, VOID = 44395, Say, Refuse, log = () => {} }) => {
  const ids = () => idsOf(q, Object.values(BORN));
  const wordsOf = text => { const lines = String(text || '').replace(/\r/g, '').split('\n').slice(1), end = lines.findIndex(l => /^[;:,.]?[@#][A-Za-z0-9]+$/.test(l.trim())); return (end < 0 ? lines : lines.slice(0, end)).join('\n').trim(); };

  // the agents a member made: the users they placed under the list themselves. [{ id, handle, name, cover, about, maker }]
  async function mine(me) {
    const at = await ids(); if (!me || !at[BORN.list]) return [];
    return (await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about FROM mench.links l JOIN mench.users u ON u.id = l.user_out
      WHERE l.user_in = $1 AND l.type = $2 AND l.creator = $3 AND u.creator = $3 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT $4`, [at[BORN.list], INCLUDE, me.id, MOST.agents]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: me.handle }));
  }
  // the agent a post asks: one of its writer's that it references, or one that the answer it replies to was written as
  async function asked(me, postId, refs) {
    const all = await mine(me); if (!all.length) return null;
    const named = all.find(a => (refs || []).includes(a.id)); if (named) return named;
    const [r] = await q(`SELECT m.user_in FROM mench.links l JOIN mench.links m ON m.post_in = l.post_out AND m.user_in = ANY($2::bigint[]) AND m.user_out IS NULL AND m.post_out IS NULL
      WHERE l.post_in = $1 AND l.post_out IS NOT NULL AND l.type = ANY($3) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id LIMIT 1`, [postId, all.map(a => a.id), [31834, 42337, 1734047]]);
    return r ? all.find(a => a.id === N(r.user_in)) || null : null;
  }
  // who answers as an agent: what its maker chose while it is connected, else their Default AI. Null with no AI app connected
  async function modelOf(me, agent) {
    const at = await ids(), [l] = at[BORN.model] ? await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $3 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC LIMIT 1`, [at[BORN.model], agent.id, me.id]) : [];
    return features.resolve(me, l ? N(l.user_out) : 0);
  }
  // an agent's notebook: { on, id, hashtag, text, mine, link } (on: it keeps one; id 0: nothing written in it yet)
  async function notebookOf(me, agent) {
    const at = await ids(), off = { on: false, id: 0, hashtag: '', text: '', mine: false, link: 0 }; if (!at[BORN.notebooks]) return off;
    const [l] = await q(`SELECT id, num FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND creator = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC LIMIT 1`, [at[BORN.notebooks], agent.id, me.id]);
    if (!l) return off;
    const [row] = N(l.num) ? await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = $1`, [N(l.num)]) : [], text = row ? await readAs(row, me) : null;
    return text === null ? { ...off, on: true, link: N(l.id) } : { on: true, id: N(row.id), hashtag: row.hashtag, text: wordsOf(text), mine: N(row.creator) === me.id, link: N(l.id) };
  }
  // the notebook is this post from now on (0: on and empty; null: it keeps none): the link before is voided
  async function notebookSet(site, me, agent, postId) {
    const at = await ids();
    return write(async run => {
      const had = await run(`SELECT id, num FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND creator = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [at[BORN.notebooks], agent.id, me.id]);
      if (postId === null ? !had.length : had.length === 1 && N(had[0].num || 0) === N(postId || 0)) return 0;
      for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) });
      if (postId !== null) await add(run, site, me.id, at[BORN.notebooks], { user_in: agent.id, user_out: me.id, num: N(postId) || null });
      return had.length + (postId === null ? 0 : 1);
    });
  }
  // After an answer written as an agent: the notebook it handed back is kept, by the version that wrote it (ai.js)
  async function noteKeep(site, me, agent, said, by) {
    const text = noteOf(said); if (!text) return null;
    const at = await ids(), [nu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [at[BORN.notebooks] || 0]), alone = await forAlone(me); if (!nu || !alone) return null;
    const made = await keep(site, me, { ...by, got: null, title: Sx('SayNotebookOf9fu7', "Notebook of {}", agent.name), body: text, refs: [nu.handle, agent.handle], limits: [alone] });
    await notebookSet(site, me, agent, made.id);
    return made;
  }

  // What the app shows a member: their agents, each with who answers as it, its notebook and how many posts of context name it
  async function page(site, me) {
    const at = await ids(), named = async id => id ? (await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = $1`, [id]))[0] || null : null;
    const app = await named(at[BORN.list]); if (!app) return { ok: false, error: Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "Custom Agents is not ready on this ledger yet") };
    const all = await mine(me), out = [], kinds = await kindIds().catch(() => []);
    for (const a of all) {
      const m = await modelOf(me, a).catch(() => null), nb = await notebookOf(me, a);
      // its context: their posts that name it and mention one of the kinds of context on a line of its own
      const [c] = kinds.length ? await q(`SELECT count(DISTINCT p.id)::int AS n FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND p.creator = $2
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = p.id AND k.user_in = ANY($3::bigint[]) AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '')`, [a.id, me.id, kinds]) : [];
      out.push({ handle: a.handle, name: a.name, cover: a.cover, about: a.about, model: m ? { to: m.how === 'chosen' ? m.handle : '', name: m.name, handle: m.handle } : null,
        notebook: { on: nb.on, text: nb.text, chars: nb.text.length, mine: nb.mine, post: nb.hashtag }, posts: c ? c.n : 0 });
    }
    return { ok: true, app, notebooks: await named(at[BORN.notebooks]), agents: out, most: MOST, choices: await features.choices(me), connected: (await features.choices(me)).length };
  }
  const own = async (me, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(), a = (await mine(me)).find(x => x.handle.toLowerCase() === want); if (!a) throw new Say(Sx('SayThatIsNotAnAgentOfYours', "That is not an agent of yours")); return a; };
  // What a member does: { do: 'new', name, about, to } | { do: 'model', agent, to } | { do: 'notebook', agent, on } | { do: 'notes', agent, text } | { do: 'remove', agent, confirmed }
  async function act(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), does = String(body && body.do || '');
    if (!at[BORN.list] || !at[BORN.model]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "Custom Agents is not ready on this ledger yet"));
    const toId = async typed => { const t = String(typed ?? '').replace(/^@/, '').trim(); if (!t) return 0; const id = await features.choiceId(me, t); if (!id) throw new Say(Sx('SayChooseAnAIAppYouHaveConnectedOrOneOfItsModel8nzp', "Choose an AI app you have connected, or one of its models")); return id; };
    const setModel = async (run, agentId, to) => { const had = await run(`SELECT id, user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $3 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [at[BORN.model], agentId, me.id]);
      if (to ? had.length === 1 && N(had[0].user_out) === to : !had.length) return 0;
      for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) });
      if (to) await add(run, site, me.id, at[BORN.model], { user_in: agentId, user_out: to });
      return had.length + (to ? 1 : 0); };
    if (does === 'new') {
      const name = nameOf(body.name), about = String(body.about ?? '').replace(/\r/g, '').trim().slice(0, MOST.about), to = await toId(body.to);
      if (name.length < 2) throw new Say(Sx('SayGiveTheAgentAName', "Give the agent a name"));
      if ((await mine(me)).length >= MOST.agents) throw new Say(Sx('SayYouHaveAgentsTheMostOneMemberKeepsRemoveOneF0ts3', "You have {} agents, the most one member keeps: remove one first", MOST.agents));
      const made = await write(async run => {
        const handle = await freeHandle(run, name);
        const id = await add(run, site, me.id, USER, { value: '@' + handle + '\n' + 'far fa-user-gear' + '\n' + name + (about ? '\n' + about : '') });
        await add(run, site, me.id, INCLUDE, { user_in: at[BORN.list], user_out: id });
        if (to) await add(run, site, me.id, at[BORN.model], { user_in: id, user_out: to });
        return { id, handle };
      });
      log('member ' + me.id + ' made an agent (user ' + made.id + ')');
      return { ok: true, agent: made.handle };
    }
    const agent = await own(me, body.agent);
    if (does === 'model') return { ok: true, agent: agent.handle, chains: await write(async run => setModel(run, agent.id, await toId(body.to))) };
    if (does === 'notebook') return { ok: true, agent: agent.handle, chains: body.on ? ((await notebookOf(me, agent)).on ? 0 : await notebookSet(site, me, agent, 0)) : await notebookSet(site, me, agent, null) };
    if (does === 'notes') {                                  // their own words become the notebook; emptied, it is on and empty
      const words = String(body.text ?? '').replace(/\r/g, '').trim().slice(0, MOST.notebook + 300), nb = await notebookOf(me, agent);
      if (!words) return { ok: true, agent: agent.handle, chains: await notebookSet(site, me, agent, 0) };
      if (nb.on && nb.id && words === nb.text) return { ok: true, agent: agent.handle, chains: 0 };
      const alone = await forAlone(me), [nu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [at[BORN.notebooks] || 0]); if (!alone || !nu) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "Custom Agents is not ready on this ledger yet"));
      const done = await publish(site, me, [Sx('SayNotebookOf9fu7', "Notebook of {}", agent.name), words.split('\n').map(l => (/^[;:,.=]?[@#]/.test(l.trim()) ? '· ' + l.trim() : l)).join('\n'), '@' + nu.handle, '@' + agent.handle, alone].join('\n'));
      return { ok: true, agent: agent.handle, chains: 1 + await notebookSet(site, me, agent, N(done.id)) };
    }
    if (does === 'remove') {
      if (!body.confirmed) return { ok: false, ask: Sx('SayRemoveTheAgentPostsThatReferenceItAreThenAns5w9q', "Remove the agent {}? Posts that reference it are then answered by nobody as it. Its user, its notebook and the posts that name it stay on the ledger.", agent.name) };
      const n = await write(async run => { const had = await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND creator = $4 AND post_in IS NULL AND post_out IS NULL`, [at[BORN.list], agent.id, INCLUDE, me.id]);
        for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) }); return had.length; });
      return { ok: true, agent: agent.handle, chains: n, removed: true };
    }
    throw new Say(Sx('SayThatIsNotSomethingAnAgentDoesHere', "That is not something an agent does here"));
  }
  const count = async me => (await mine(me)).length;
  return { mine, asked, modelOf, notebookOf, noteKeep, page, act, count };
};

module.exports = Object.assign(agentsOf, { SPEC, BORN, MODEL, REWORD, MOST, roleText, noteOf, nameOf });
