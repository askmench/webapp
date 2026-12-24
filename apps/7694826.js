// App 7694826 on mench.com: Custom Agents (@CustomAgents), with Agent Notebooks (@AgentAndLoopNotebooks).
// What Mench is, in full: https://mench.com/about
//
// An agent is a source its member makes: a model, its instructions, skills and knowledge, referenced anywhere. Each keeps
// notes between runs and starts the next run from them; its member can read, edit or clear them.
//
// Kept wholly on the ledger:
//
//   @CustomAgents      the app, and the list: an agent is a user its member made, placed under it by them
//   an agent           a user: its name, its picture, and what it is for (its description, told to the model as its role)
//   @AgentModel        a hidden type of link: from an agent to the AI app, or the one version of it, that answers as it.
//                      With none, its maker's Default AI answers (apps/3895805.js)
//   its skills         the notes of its maker that reference @Skill and the agent: how it answers and what it knows. They are told
//                      when the agent answers (context.js). Any other note that names it asks it something
//   @AgentConnections  a hidden type of link: from an agent to a connection of its maker's it may use, one for each. With a link
//                      to @Connections, the list of all of them, it may use those alone; without, whichever its member may
//   @AIAgentBudget     a hidden type of link: from its maker to the agent, its value the most the answers written as it may cost
//                      in any 30 days, in US dollars, whoever asked and whoever paid. Past it, it answers nobody
//   a space            placed under the agent by its maker, as a space is under a connection that is shared with it. Whoever opens
//                      that space, or one under it, may ask the agent: answered by an AI model they connected themselves, or by one
//                      shared with the space, and told of its context what everybody who reads the answer may read. Each has a
//                      notebook with it of their own. What the agent is stays its maker's to change
//   @AgentAndLoopNotebooks  a hidden type of link: from an agent to its maker (or to another who asks it), its number the post that
//                      holds the notebook the agent keeps for them (none yet: no number). While it stands the agent keeps a
//                      notebook; voided, it keeps none.
//                      A loop keeps one the same way: a link from its writer at the loop's note says that it does, and one for each
//                      AI app that answers it, that app's id its value, says which post holds what that app wrote down
//
// A post that references an agent of its writer's is answered by the agent's model, as the agent: told its role, its
// context and its notebook. A reply to an answer written as an agent is answered as that agent again. The answer is
// written by the exact version that answered, as every answer is, and names the agent on a line of its own.
//
// The notebook spends no question of its own: the answer's own JSON carries the notebook as it should stand after it
// (ai.js), which is kept as a post by the version that wrote it, limited to the agent's maker. Their own words, written
// in the app, stand as the notebook until the agent's next answer rewrites it.
'use strict';
const Sx = require('../say');
const spaces = require('../spaces');
const skill = require('../skills').reads({ KeepTheNotebookOfALoop: { needs: 'most', may: 'notebook', holds: ['"notebook"'] }, AnswerAsAnAgent: { needs: 'agent, about, keeps, notebook', may: 'name, maker, most', holds: ['"notebook"'] } });      // what a model is told, as the ledger has it
const N = Number, INCLUDE = 4230;

const BORN = { list: 'customagents', model: 'agentmodel', notebooks: 'agentnotebooks', uses: 'agentconnections', limit: 'aiagentbudget', connections: 'pmsconnections' };
const MOST = { agents: 40, name: 60, about: 1200, notebook: 1500, told: 1800 };

/* What the model is told when it answers as an agent, before the post (pure). notebook: { on, text } */
const roleText = (agent, notebook) => skill('AnswerAsAnAgent', { agent: agent.handle, name: agent.name, maker: agent.maker, about: String(agent.about || '').trim().slice(0, MOST.about),
  keeps: !!(notebook && notebook.on), notebook: notebook ? String(notebook.text || '').trim().slice(0, MOST.told) : '', most: MOST.notebook });
// what it is told on a run of a loop that keeps a notebook: what the last run wrote down
const loopText = notebook => skill('KeepTheNotebookOfALoop', { notebook: String((notebook && notebook.text) || '').trim().slice(0, MOST.told), most: MOST.notebook });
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
     madeFrom(id), fromLines(ids)       the closed notes something in a kept note came from, and the lines that say so (ai.js)
     connections(me)                    the connections a member made: [{ id, handle, name, service }]
     paidAs(agent's id)                 what the answers written as an agent cost in the last 30 days, in US dollars
     publish(site, me, text)            a post of the member's own
     USER, VOID, Say, Refuse */
const agentsOf = ({ q, idsOf, write, add, freeHandle, features, readAs, keep, forAlone, publish, madeFrom = async () => [], fromLines = () => [], kindIds = async () => [], connections = async () => [], paidAs = async () => 0, USER = 12274, VOID = 44395, Say, Refuse, log = () => {} }) => {
  const ids = () => idsOf(q, Object.values(BORN));
  const wordsOf = text => { const lines = String(text || '').replace(/\r/g, '').split('\n').slice(1), end = lines.findIndex(l => /^[;:,.]?[@#][A-Za-z0-9]+$/.test(l.trim())); return (end < 0 ? lines : lines.slice(0, end)).join('\n').trim(); };

  // the agents a member made: the users they placed under the list themselves. [{ id, handle, name, cover, about, maker, makerId }]
  async function mine(me) {
    const at = await ids(); if (!me || !at[BORN.list]) return [];
    return (await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about FROM mench.links l JOIN mench.users u ON u.id = l.user_out
      WHERE l.user_in = $1 AND l.type = $2 AND l.creator = $3 AND u.creator = $3 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT $4`, [at[BORN.list], INCLUDE, me.id, MOST.agents]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: me.handle, makerId: N(me.id) }));
  }
  // those others share with a space the member opens, or with one above it, each with those spaces: [{ ..., spaces: [{ id, handle, name }] }]
  async function theirs(me) {
    const at = await ids(), inSpaces = me && at[BORN.list] ? await spaces.told(me) : []; if (!inSpaces.length) return [];
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about, u.creator, w.handle AS maker, s.user_out AS space FROM mench.links s JOIN mench.users u ON u.id = s.user_in AND u.creator = s.creator JOIN mench.users w ON w.id = u.creator
      WHERE s.user_out = ANY($1::bigint[]) AND s.type = $2 AND s.creator <> $3 AND s.post_in IS NULL AND s.post_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $4 AND l.user_out = u.id AND l.type = $2 AND l.creator = u.creator AND l.post_in IS NULL AND l.post_out IS NULL) ORDER BY s.id LIMIT 200`, [inSpaces.map(t => N(t.id)), INCLUDE, me.id, at[BORN.list]]), out = new Map();
    for (const r of rows) { const t = inSpaces.find(x => N(x.id) === N(r.space)), a = out.get(N(r.id)) || { id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: r.maker, makerId: N(r.creator), spaces: [] };
      a.spaces.push({ id: N(t.id), handle: t.handle, name: t.name }); out.set(a.id, a); }
    return [...out.values()].slice(0, MOST.agents);
  }
  // whom a member may ask: their own first
  const usable = async me => { const [own, shared] = await Promise.all([mine(me), theirs(me)]); return [...own, ...shared]; };
  // the agent a post asks: one its writer may ask that it references, or one that the answer it replies to was written as
  // (`wholes`: the answers whose ideas it replies to, since an idea does not name the agent)
  async function asked(me, postId, refs, wholes = []) {
    const all = await usable(me); if (!all.length) return null;
    const named = all.find(a => (refs || []).includes(a.id)); if (named) return named;
    const [r] = await q(`SELECT m.user_in FROM mench.links m WHERE m.user_in = ANY($2::bigint[]) AND m.user_out IS NULL AND m.post_out IS NULL AND (m.post_in = ANY($4::bigint[])
      OR m.post_in IN (SELECT l.post_out FROM mench.links l WHERE l.post_in = $1 AND l.post_out IS NOT NULL AND l.type = ANY($3) AND l.user_in IS NULL AND l.user_out IS NULL)) ORDER BY m.id LIMIT 1`, [postId, all.map(a => a.id), [31834, 1734047], wholes]);      // (a community note asks nobody)
    return r ? all.find(a => a.id === N(r.user_in)) || null : null;
  }
  // the AI app or the version chosen to answer as an agent: by whoever asks, for themselves, else by its maker. 0 where nobody chose
  async function chosen(me, agent) {
    const at = await ids(), [l] = at[BORN.model] ? await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = ANY($3::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL ORDER BY (creator = $4) DESC, id DESC LIMIT 1`, [at[BORN.model], agent.id, [me.id, agent.makerId || me.id], me.id]) : [];
    return l ? N(l.user_out) : 0;
  }
  // who answers as an agent: what was chosen while whoever asks has it connected, else their Default AI. Null where they connected no AI app
  const modelOf = async (me, agent) => features.resolve(me, await chosen(me, agent));
  // the connections an agent may use, as its maker chose: a Set of their ids, or null for whichever its member may
  async function usesOf(agent) {
    const at = await ids(); if (!agent || !at[BORN.uses]) return null;
    const rows = await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $3 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [at[BORN.uses], agent.id, agent.makerId]), all = rows.map(r => N(r.user_out)), only = N(at[BORN.connections]);
    return only && all.includes(only) ? new Set(all.filter(id => id !== only)) : null;
  }
  // the most the answers written as it may cost in 30 days, in US dollars; null where its maker set none
  async function limitOf(agent) {
    const at = await ids(), [l] = agent && at[BORN.limit] ? await q(`SELECT value FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id + 0 DESC LIMIT 1`, [at[BORN.limit], agent.makerId, agent.id]) : [], v = l ? Number(String(l.value || '').replace(/[$,\s]/g, '')) : 0;
    return Number.isFinite(v) && v > 0 ? v : null;
  }
  // whether that limit is reached: { cap, spent }, or null
  async function over(agent) { const cap = await limitOf(agent); if (!cap) return null; const spent = await paidAs(agent.id); return spent >= cap ? { cap, spent } : null; }
  // an agent's notebook: { on, id, hashtag, text, mine, link, from } (on: it keeps one; id 0: nothing written in it yet; from: the closed notes something in it came from)
  async function notebookOf(me, agent) {
    const at = await ids(), off = { on: false, id: 0, hashtag: '', text: '', mine: false, link: 0, from: [] }; if (!at[BORN.notebooks]) return off;
    const [l] = await q(`SELECT id, num FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND creator = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id + 0 DESC LIMIT 1`, [at[BORN.notebooks], agent.id, me.id]);
    if (!l) return off;
    const [row] = N(l.num) ? await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = $1`, [N(l.num)]) : [], text = row ? await readAs(row, me) : null;
    return text === null ? { ...off, on: true, link: N(l.id) } : { from: await madeFrom(row.id), on: true, id: N(row.id), hashtag: row.hashtag, text: wordsOf(text), mine: N(row.creator) === me.id, link: N(l.id) };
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
  // It leads to each closed note it holds something of (`had`, and `id` where the question was closed): it is told where they may be (ai.js, notebookFor)
  async function noteKeep(site, me, agent, said, by, { had = [], id = 0, closed = false } = {}) {
    const text = noteOf(said); if (!text) return null;
    const at = await ids(), [nu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [at[BORN.notebooks] || 0]), alone = await forAlone(me); if (!nu || !alone) return null;
    const made = await keep(site, me, { ...by, got: null, title: Sx('SayNotebookOf9fu7', "{Notebook} of {}", agent.name), body: text, refs: [nu.handle, agent.handle], limits: [alone], more: fromLines([...had, ...(closed && id ? [id] : [])]) });
    await notebookSet(site, me, agent, made.id);
    return made;
  }

  /* The notebooks loops keep, for their writer: Map(the loop's post → { on, books: [{ app, id, hashtag, text, mine }] }), the loops that keep one alone */
  async function loopBooks(me, posts) {
    const at = await ids(), out = new Map(); if (!me || !at[BORN.notebooks] || !posts.length) return out;
    const rows = await q(`SELECT id, post_out, num, value FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $2 AND post_out = ANY($3::bigint[]) AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [at[BORN.notebooks], me.id, posts.map(N)]);
    const held = new Map((rows.some(r => N(r.num)) ? await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = ANY($1::bigint[])`, [rows.map(r => N(r.num)).filter(Boolean)]) : []).map(p => [N(p.id), p]));
    for (const r of rows) { const book = out.get(N(r.post_out)) || { on: false, books: [] }, app = N(r.value); if (!app) book.on = true; else { const row = held.get(N(r.num)), text = row ? await readAs(row, me) : null; book.books = [...book.books.filter(b => b.app !== app), ...(text === null ? [] : [{ app, id: N(row.id), hashtag: row.hashtag, text: wordsOf(text), mine: N(row.creator) === me.id }])]; } out.set(N(r.post_out), book); }
    for (const [post, b] of out) if (!b.on) out.delete(post);
    return out;
  }
  // what an AI app that answers a run of a loop goes on from: { on, text }. `among`: how many AIs the run asks. A loop that asks one keeps one
  // notebook, whoever wrote in it last (@Auto may choose another each time, and one that is out of credit is stood in for); of several, each its
  // own, one that stands in for another (`standsFor`) that one's
  async function loopBook(me, post, app, { among = 0, standsFor = 0 } = {}) {
    const b = (await loopBooks(me, [post])).get(N(post)); if (!b) return { on: false, text: '' };
    const newest = b.books[b.books.length - 1], of = id => b.books.find(x => x.app === N(id));
    return { on: true, ...((among === 1 ? newest : of(app) || (among > 1 ? of(standsFor) : newest)) || { text: '' }) };
  }
  // a loop's notebook on or off (`app` 0), or one app's (post: the one that holds it from now on, 0: emptied). Off, what was written down is let go of too
  // (`alone`: the loop keeps this one and no other)
  async function loopSet(site, me, post, app, to, alone = false) {
    const at = await ids(); if (!at[BORN.notebooks]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "{Custom Agents} is not ready on this {ledger} yet"));
    return write(async run => {
      const had = (await run(`SELECT id, num, value FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $2 AND post_out = $3 AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [at[BORN.notebooks], me.id, N(post)])), of = had.filter(l => (app ? N(l.value) === N(app) || (alone && N(l.value)) : to ? !N(l.value) : true));
      if (app ? of.length === (to ? 1 : 0) && (!to || N(of[0].num) === N(to)) : to ? of.length === 1 : !of.length) return 0;
      for (const l of of) await add(run, site, me.id, VOID, { voids: N(l.id) });
      if (to) await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_out => $4, p_num => $5, p_value => $6)`, [site.id, me.id, at[BORN.notebooks], N(post), app ? N(to) : null, app ? String(N(app)) : null]);
      return of.length + (to ? 1 : 0);
    });
  }
  // After a run of such a loop: what this app wrote down is kept, by the version that wrote it, where it is not what stood there
  async function loopKeep(site, me, loop, app, said, by, { was = '', among = 0 } = {}) {
    const text = noteOf(said), at = await ids(), [nu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [at[BORN.notebooks] || 0]), alone = await forAlone(me); if (!text || text === was || !nu || !alone) return null;
    const made = await keep(site, me, { ...by, got: null, title: Sx('SayNotebookOf9fu7', "{Notebook} of {}", '#' + loop.hashtag), body: text, refs: [nu.handle], limits: [alone], more: ['#' + loop.hashtag] });
    await loopSet(site, me, loop.id, N(app), made.id, among === 1);
    return made;
  }
  // A loop's writer turns its notebook on or off, or rewrites what an app wrote down: { on } | { app: its handle, text }. `apps`: the AI apps, as the ledger lists them
  async function loopAct(site, me, loop, body, apps) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (body.text === undefined) return { ok: true, chains: await loopSet(site, me, loop.id, 0, !!body.on) };
    const app = apps.find(a => a.handle.toLowerCase() === String(body.app || '').replace(/^@/, '').toLowerCase()), at = await ids(), words = String(body.text ?? '').replace(/\r/g, '').trim().slice(0, MOST.notebook + 300), had = app ? await loopBook(me, loop.id, app.id) : { on: false };
    if (!app || !had.on) throw new Say(Sx('SayThatLoopKeepsNoNotebook', "That {loop} keeps no {notebook}"));
    if (!words) return { ok: true, chains: await loopSet(site, me, loop.id, app.id, 0) }; if (words === had.text) return { ok: true, chains: 0 };
    const alone = await forAlone(me), [nu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [at[BORN.notebooks]]), done = await publish(site, me, [Sx('SayNotebookOf9fu7', "{Notebook} of {}", '#' + loop.hashtag).replace(/#(?=\w)/g, '#\u2060'), words.split('\n').map(l => (/^[;:,.=]?[@#]/.test(l.trim()) ? '· ' + l.trim() : l)).join('\n'), '@' + nu.handle, '#' + loop.hashtag, alone].join('\n'));
    return { ok: true, chains: 1 + await loopSet(site, me, loop.id, app.id, N(done.id)) };
  }

  // the links of a type (`creator`'s) made to be exactly these: { user_in, user_out, value }. The number of chains written
  async function linksSet(site, me, type, had, want) {
    const same = (l, w) => N(l.user_in) === N(w.user_in) && N(l.user_out) === N(w.user_out) && String(l.value ?? '') === String(w.value ?? ''), gone = had.filter((l, i) => !want.some(w => same(l, w)) || had.findIndex(x => same(x, l)) < i), more = want.filter(w => !had.some(l => same(l, w)));
    return gone.length || more.length ? write(async run => { for (const l of gone) await add(run, site, me.id, VOID, { voids: N(l.id) }); for (const w of more) await add(run, site, me.id, type, w); return gone.length + more.length; }) : 0;
  }

  // What the app shows a member: their agents, each with who answers as it, its notebook, how many skills it has, the
  // connections it may use, what it may spend and the spaces it is shared with; and the agents others share with their spaces
  async function page(site, me) {
    const at = await ids(), named = async id => id ? (await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = $1`, [id]))[0] || null : null;
    const app = await named(at[BORN.list]); if (!app) return { ok: false, error: Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "{Custom Agents} is not ready on this {ledger} yet") };
    const all = await usable(me), out = [], kinds = await kindIds().catch(() => []), conns = await connections(me).catch(() => []), opens = (await spaces.told(me)).filter(t => t.opens !== false);
    for (const a of all) {
      const own = a.makerId === N(me.id);
      const m = await modelOf(me, a).catch(() => null), nb = await notebookOf(me, a);
      // its skills: their notes that name it and reference @Skill on a line of its own
      const [c] = kinds.length ? await q(`SELECT count(DISTINCT p.id)::int AS n FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND p.creator = $2
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = p.id AND k.user_in = ANY($3::bigint[]) AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '')`, [a.id, a.makerId, kinds]) : [];
      const uses = own ? await usesOf(a) : null, cap = own ? await limitOf(a) : null, shared = own && opens.length ? new Set((await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND creator = $3 AND user_out = ANY($4::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [a.id, INCLUDE, me.id, opens.map(t => N(t.id))])).map(r => N(r.user_out))) : new Set();
      out.push({ handle: a.handle, name: a.name, cover: a.cover, about: a.about, model: m ? { to: m.how === 'chosen' ? m.handle : '', name: m.name, handle: m.handle } : null,
        notebook: { on: nb.on, text: nb.text, chars: nb.text.length, mine: nb.mine, post: nb.hashtag }, posts: c ? c.n : 0,
        ...(own ? { uses: uses ? conns.filter(x => uses.has(N(x.id))).map(x => x.handle) : null, limit: { cap, spent: Math.round(await paidAs(a.id).catch(() => 0) * 1e4) / 1e4 }, spaces: opens.filter(t => shared.has(N(t.id))).map(t => ({ handle: t.handle, name: t.name, cover: t.cover || '' })) }
          : { maker: a.maker, spaces: a.spaces.map(t => ({ handle: t.handle, name: t.name })) }) });
    }
    return { ok: true, app, notebooks: await named(at[BORN.notebooks]), agents: out, most: MOST, choices: await features.choices(me), connected: (await features.choices(me)).length, connections: conns.map(x => ({ handle: x.handle, name: x.name, service: x.service })), opens: opens.map(t => ({ handle: t.handle, name: t.name })) };
  }
  const found = (all, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(); return all.find(x => x.handle.toLowerCase() === want) || null; };
  const own = async (me, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(), a = (await mine(me)).find(x => x.handle.toLowerCase() === want); if (!a) throw new Say(Sx('SayThatIsNotAnAgentOfYours', "That is not {an agent} of yours")); return a; };
  // What a member does: { do: 'new', name, about, to } | { do: 'model', agent, to } | { do: 'notebook', agent, on } | { do: 'notes', agent, text } | { do: 'remove', agent, confirmed }
  //   | { do: 'uses', agent, only, connections: [handles] } | { do: 'limit', agent, value } | { do: 'space', agent, space, on }. An agent somebody else shares: its model and its notebook, for themselves
  async function act(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), does = String(body && body.do || '');
    if (!at[BORN.list] || !at[BORN.model]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "{Custom Agents} is not ready on this {ledger} yet"));
    const toId = async typed => { const t = String(typed ?? '').replace(/^@/, '').trim(); if (!t) return 0; const id = await features.choiceId(me, t); if (!id) throw new Say(Sx('SayChooseAnAIModelYouHaveConnectedOrOneOfItsVer9xhv', "Choose {an AI model} you have connected, or one of its {versions}")); return id; };
    const setModel = async (run, agentId, to) => { const had = await run(`SELECT id, user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $3 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [at[BORN.model], agentId, me.id]);
      if (to ? had.length === 1 && N(had[0].user_out) === to : !had.length) return 0;
      for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) });
      if (to) await add(run, site, me.id, at[BORN.model], { user_in: agentId, user_out: to });
      return had.length + (to ? 1 : 0); };
    if (does === 'new') {
      const name = nameOf(body.name), about = String(body.about ?? '').replace(/\r/g, '').trim().slice(0, MOST.about), to = await toId(body.to);
      if (name.length < 2) throw new Say(Sx('SayGiveTheAgentAName', "Give the {agent} a name"));
      if ((await mine(me)).length >= MOST.agents) throw new Say(Sx('SayYouHaveAgentsTheMostOneMemberKeepsRemoveOneF0ts3', "You have {} {agents}, the most one {member} keeps: remove one first", MOST.agents));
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
    const agent = ['model', 'notebook', 'notes'].includes(does) ? found(await usable(me), body.agent) || await own(me, body.agent) : await own(me, body.agent);
    const links = async (type, more, args) => (await q(`SELECT id, user_in, user_out, value FROM mench.links WHERE type = $1 AND creator = $2 AND post_in IS NULL AND post_out IS NULL AND ${more} ORDER BY id`, [type, me.id, ...args]));
    if (does === 'uses') {                                   // the connections it may use: whichever its member may, or those chosen and no others
      if (!at[BORN.uses] || !at[BORN.connections]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "{Custom Agents} is not ready on this {ledger} yet"));
      const want = new Set((Array.isArray(body.connections) ? body.connections : []).map(h => String(h).replace(/^@/, '').toLowerCase())), chose = body.only ? (await connections(me)).filter(c => want.has(String(c.handle).toLowerCase())) : [];
      return { ok: true, agent: agent.handle, chains: await linksSet(site, me, at[BORN.uses], await links(at[BORN.uses], 'user_in = $3', [agent.id]), !body.only ? [] : [{ user_in: agent.id, user_out: N(at[BORN.connections]) }, ...chose.map(c => ({ user_in: agent.id, user_out: N(c.id) }))]) };
    }
    if (does === 'limit') {
      if (!at[BORN.limit]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "{Custom Agents} is not ready on this {ledger} yet"));
      const typed = String(body.value ?? '').replace(/[$,\s]/g, ''), v = typed === '' ? null : Number(typed); if (v !== null && !(Number.isFinite(v) && v > 0 && v < 1e7)) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
      return { ok: true, agent: agent.handle, chains: await linksSet(site, me, at[BORN.limit], await links(at[BORN.limit], 'user_in = $2 AND user_out = $3', [agent.id]), v === null ? [] : [{ user_in: me.id, user_out: agent.id, value: String(Math.round(v * 100) / 100) }]) };
    }
    if (does === 'space') {                                   // a space they are in: its members may ask the agent
      const t = spaces.find(await spaces.now(), body.space), opens = t && (await spaces.told(me)).some(x => N(x.id) === N(t.id) && x.opens !== false); if (!opens) throw new Say(Sx('SayShareAnAgentWithASpaceYouAreIn', "Share {an agent} with {a space} you are in"));
      return { ok: true, agent: agent.handle, chains: await linksSet(site, me, INCLUDE, await links(INCLUDE, 'user_in = $3 AND user_out = $4', [agent.id, N(t.id)]), body.on ? [{ user_in: agent.id, user_out: N(t.id) }] : []) };
    }
    if (does === 'model') return { ok: true, agent: agent.handle, chains: await write(async run => setModel(run, agent.id, await toId(body.to))) };
    if (does === 'notebook') return { ok: true, agent: agent.handle, chains: body.on ? ((await notebookOf(me, agent)).on ? 0 : await notebookSet(site, me, agent, 0)) : await notebookSet(site, me, agent, null) };
    if (does === 'notes') {                                  // their own words become the notebook; emptied, it is on and empty
      const words = String(body.text ?? '').replace(/\r/g, '').trim().slice(0, MOST.notebook + 300), nb = await notebookOf(me, agent);
      if (!words) return { ok: true, agent: agent.handle, chains: await notebookSet(site, me, agent, 0) };
      if (nb.on && nb.id && words === nb.text) return { ok: true, agent: agent.handle, chains: 0 };
      const alone = await forAlone(me), [nu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [at[BORN.notebooks] || 0]); if (!alone || !nu) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisLedgerYet61el', "{Custom Agents} is not ready on this {ledger} yet"));
      const done = await publish(site, me, [Sx('SayNotebookOf9fu7', "{Notebook} of {}", agent.name), words.split('\n').map(l => (/^[;:,.=]?[@#]/.test(l.trim()) ? '· ' + l.trim() : l)).join('\n'), '@' + nu.handle, '@' + agent.handle, alone, ...fromLines(nb.from)].join('\n'));
      return { ok: true, agent: agent.handle, chains: 1 + await notebookSet(site, me, agent, N(done.id)) };
    }
    if (does === 'remove') {
      if (!body.confirmed) return { ok: false, ask: Sx('SayRemoveTheAgentNotesThatReferenceItAreThenAns39ec', "Remove the {agent} {}? {Notes} that reference it are then answered by nobody as it. Its {source}, its {notebook} and the {notes} that name it stay on the {ledger}.", agent.name) };
      const n = await write(async run => { const had = await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND creator = $4 AND post_in IS NULL AND post_out IS NULL`, [at[BORN.list], agent.id, INCLUDE, me.id]);
        for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) }); return had.length; });
      return { ok: true, agent: agent.handle, chains: n, removed: true };
    }
    throw new Say(Sx('SayThatIsNotSomethingAnAgentDoesHere', "That is not something {an agent} does here"));
  }
  const count = async me => (await mine(me)).length;
  return { mine, usable, asked, chosen, modelOf, usesOf, limitOf, over, notebookOf, noteKeep, loopBooks, loopBook, loopKeep, loopAct, page, act, count };
};

module.exports = Object.assign(agentsOf, { BORN, MOST, roleText, loopText, noteOf, nameOf });
