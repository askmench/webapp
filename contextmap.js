'use strict';
// Context management, as one thing on the ledger (Shervin, 15 December 2026).
//
// 8:59 am: "Mench becomes an ultimate middle app that can coordinate and manage context in the best possible way ...
// establish Mench as the ultimate kind of AI coordinator, an AI manager, an AI context distributor". He then chose twelve
// of twenty ideas, in two forms answered before 10:00 am.
// 10:02 am: "All these features within context management should be added to the About page under the Context section and
// collectively referenced to communicate with the whole world how Mench helps everyone better manage their context with
// all the top AI models they choose to engage with. Make sure to use the Mench protocol throughout consistently."
//
// On the ledger:
//
//     @ContextManagement  ->  a stage, num 1 .. 5        Build, Assemble, Run, Test, Share, in that order
//     a stage             ->  a feature, num 1 .. n       a user: one the ledger had already (AI Memory, My Data, Auto),
//                                                         or one of the twelve chosen, written here
//     @ContextBeingBuilt  ->  a feature                   it is not live yet. Taken off this list the day it ships
//
// So a feature is a user, a stage is the list of its features, and the whole is one user that references them all.
// Nothing on the About page names a feature: the page reads this list, and what is live is what is not under
// @ContextBeingBuilt. A feature renamed, moved to another stage or added on the ledger follows on the page.
const born = require('./born');
const ledgerOrder = require('./ledgerorder');

const INCLUDE = 4230, N = Number;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const HEAD = 'ContextManagement', BUILDING = 'ContextBeingBuilt';
// [handle, name, picture, what it is for, the users the ledger has already that belong to it (by the handles they were born with)]
const STAGES = [
  ['ContextBuild', 'Build Context', 'far fa-cubes', 'Turn what you already have into context your AIs can use: what you tell them, what they should remember, your documents, and the conversations you had elsewhere.', ['AIInstructions', 'AISkills', 'AIMemory', 'AIKnowledge', 'MyData']],
  ['ContextAssemble', 'Assemble Context', 'far fa-layer-group', 'Decide what each model is told for each post. What applies is found by fixed rules, with no AI asked and no tokens spent, and every answer says what it was told.', ['AIContext', 'AICommands']],
  ['ContextRun', 'Run With Context', 'far fa-play', 'The same context, whichever model answers: one you name, one the rules choose, several at once, a team, a workflow or a loop.', ['Auto', 'AllModels', 'AITeam', 'AIWorkflow', 'Loops']],
  ['ContextTest', 'Test Context', 'far fa-flask', 'Several models, the same context, measured: answers side by side, what each took and cost, and which you picked as best.', ['AIRanking', 'BestAnswer', 'AIUsage']],
  ['ContextShare', 'Share Context', 'far fa-share-nodes', 'Context and results travel by the same limits that share any post: to your team, to your other AI apps, or to everyone.', ['AIPacks', 'API']]];
// the twelve he chose: [stage, handle, name, picture, what it does]. Each is written under its stage and under @ContextBeingBuilt
const CHOSEN = [
  ['ContextBuild', 'ContextHub', 'Context Hub', 'far fa-sitemap', 'One app that lists everything your AIs are told, by layer: the site, each project, you, each agent, each chat. Each item shows its size, where it applies, when it was last told, and a switch.'],
  ['ContextBuild', 'Distill', 'Distill', 'far fa-filter', 'Point it at a conversation, a document, a web page or an import, and one of your models breaks it into entities, which are users, and intents, which are posts: facts, decisions, tasks, open questions. You tick what to keep, and each kept piece links back to its source.'],
  ['ContextBuild', 'KnowledgeSources', 'Knowledge Sources', 'far fa-file-import', 'A PDF, a Word file, a text file or a web address becomes a knowledge document split into parts. A Google Drive folder or a GitHub repository is a source that stays current through its connection.'],
  ['ContextAssemble', 'ThreadMemory', 'Thread Memory', 'far fa-timeline', 'A long chat keeps a running summary as a post you can read and edit, written by your Default AI. Each answer is told the summary, the posts you pinned to the chat and the latest posts.'],
  ['ContextRun', 'CustomAgents', 'Custom Agents', 'far fa-user-gear', 'An agent is a user you create: its model, its instructions, skills and knowledge, the connections it may use, and its limits. Reference it in a post, a loop or a workflow step, and share it with a project.'],
  ['ContextRun', 'AgentNotebooks', 'Agent Notebooks', 'far fa-book', 'Each agent and each loop keeps notes between runs: what it did, what it learned, what is pending. The next run starts from them. You can read, edit or clear them.'],
  ['ContextTest', 'ModelArena', 'Model Arena', 'far fa-table-columns', 'A post answered by several models opens side by side: the answer, tokens, cost and seconds for each. One model can review another\'s answer, and one answer can say where they agree and where they differ.'],
  ['ContextTest', 'ContextCosts', 'Context Costs', 'far fa-scale-balanced', 'What each item of context cost you in tokens told, how often it was used, and what is never used, oversized, repeated or out of date. One press switches an item off.'],
  ['ContextShare', 'ProjectContext', 'Project Context', 'far fa-folder-tree', 'A project\'s shared library of instructions, skills, memory, knowledge and agents that every member\'s AI uses there, with who may edit it. Your own items stay on top, and private ones stay private.'],
  ['ContextShare', 'ContextServer', 'Context Server', 'far fa-server', 'Claude, ChatGPT and other AI apps connect to Mench and are given the same context Mench would tell: instructions, skills, memory and knowledge. They send back memories and results as posts.'],
  ['ContextShare', 'ShareResults', 'Share Results', 'far fa-share-from-square', 'Share a chat, an answer or a whole run with only you, a project, named people or everyone, with or without the context behind it. A shared copy never carries private context.'],
  ['ContextShare', 'ContextStore', 'Context Store', 'far fa-store', 'A public shelf of packs, agents and skills. Following one keeps you on its maker\'s latest version; copying makes it your own. Each shows what it holds, its size and how many use it.']];
const SPEC = {
  users: [
    { handle: HEAD, name: 'Context Management', cover: 'far fa-diagram-project',
      bio: 'How Mench helps you manage your context across every AI model you choose: build it once, as users and posts on the ledger, decide what each model is told, run any model with it, test models against each other, and share it. It lists the five stages, and each stage lists its features.' },
    { handle: BUILDING, name: 'Context Being Built', cover: 'far fa-hammer',
      bio: 'The features of context management that were chosen and are not live yet. A feature is taken off this list the day it ships.' },
    ...STAGES.map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, under: [[HEAD, i + 1]] })),
    ...CHOSEN.map(([stage, handle, name, cover, bio]) => ({ handle, name, cover, bio, under: [[stage, STAGES.find(s => s[0] === stage)[4].length + 1 + CHOSEN.filter(c => c[0] === stage).findIndex(c => c[1] === handle)], [BUILDING, null]] }))],
  place: STAGES.flatMap(([stage, , , , had]) => had.map((h, i) => [stage, h, i + 1, null])) };

module.exports = ({ pool, q, registry, pulse = async () => 0, log = () => {} }) => {
  const memo = { at: -1, data: null };
  const ensure = ({ domain, creator, by = 'Shervin' }) => registry.model(pool, { domain, creator, by, spec: SPEC, log });
  // the whole of it, read from the ledger: { handle, name, cover, about, building: {handle, name}, stages: [{ ..., items: [{ ..., building }] }] }
  async function read() {
    const v = await pulse().catch(() => 0);
    if (memo.at === v && v && memo.data) return memo.data;
    const ids = await born.idsOf(q, [HEAD, BUILDING]), head = N(ids[HEAD.toLowerCase()]) || 0, hold = N(ids[BUILDING.toLowerCase()]) || 0;
    if (!head) return null;
    const one = async id => (await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = $1`, [id]))[0];
    const under = id => q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [id, INCLUDE]);
    const shape = r => ({ handle: r.handle, name: r.name, cover: r.cover, about: r.about });
    const h = await one(head), b = hold ? await one(hold) : null, waits = new Set(hold ? (await under(hold)).map(r => N(r.id)) : []);
    const stages = [];
    for (const s of await under(head)) stages.push({ ...shape(s), items: (await under(N(s.id))).map(r => ({ ...shape(r), building: waits.has(N(r.id)) })) });
    memo.data = { ...shape(h), building: b ? shape(b) : null, stages }; memo.at = v;
    return memo.data;
  }
  return { SPEC, HEAD, BUILDING, ensure, read };
};
module.exports.SPEC = SPEC;
