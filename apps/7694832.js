// App 7694832 on mench.com: Model Arena (@ModelArena).
'use strict';
// Model Arena (Shervin chose it on 15 December 2026, the thirteenth of the twenty context ideas, and greenlit it on
// 16 December): "A post answered by several models opens side by side: answer, tokens, cost and seconds for each, with
// names hidden until you pick if you choose. Two commands: AI Review (one model checks another's answer) and AI Consensus
// (one answer says where they agree and differ)."
//
// The arena itself asks no model anything and writes nothing: it reads what the ledger holds already. Every answer is a
// post by the exact version that wrote it, with what it took on lines of its own (ai.js, traces), and the answer a member
// picks as the best is the link @BestAnswer that AI Usage and @Auto read too (ai.js, pickBest).
//
// On the ledger:
//   @AIReview       a command (a user under @AICommands). Referenced in a reply to an answer, the AI app referenced beside
//                   it (the member's Default AI when none is) checks that answer in place of answering anew.
//   @AIConsensus    a command. Referenced in a reply to a post several models answered, or to one of those answers, the
//                   AI app referenced beside it writes one answer that says where they agree and where they differ.
// Either is asked by a post its member publishes, as any answer is: with their own key, within their budget and their
// guardrails, and written on the ledger with what it took. No word of a post asks for either: only the reference does.
// The model whose answer is replied to is not asked beside the command (it would be reviewing itself), unless the post
// references its AI app.
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const skill = require('../skills').reads({ ReviewAnAnswer: { needs: 'answer', may: 'by' }, FindWhereAnswersAgree: { needs: 'question', may: 'count', lists: { answers: 'answer, by?, words' } } });      // what a model is told, as the ledger has it
const { idsOf } = require('../born');

const N = Number;
const BORN = { app: 'ModelArena', review: 'AIReview', consensus: 'AIConsensus' };
const ASKS = { aireview: 'review', aiconsensus: 'consensus' };      // what ai.js is told a post asks, by the handle each command was born with (as harness.ASKS)
const MOST = { answers: 8, each: 6000, shown: 6000, list: 40, read: 400, title: 140 };
const COMMANDS = [
  { handle: BORN.review, name: 'AI Review', cover: 'far fa-magnifying-glass-chart',
    bio: 'Reference it in a reply to an AI\'s answer, beside the AI app that is to check it, and that app reviews the answer in place of answering anew: what in it is right, what is wrong or unsupported, and what is missing. With no AI app beside it, your default AI reviews. The model that wrote the answer is not asked, unless you reference its app. No word of a post asks for a review: only this reference does.' },
  { handle: BORN.consensus, name: 'AI Consensus', cover: 'far fa-scale-balanced',
    bio: 'Reference it in a reply to a post that several models answered, or to one of those answers, beside the AI app that is to write it, and that app writes one answer saying where the answers agree, where they differ and who says what. With no AI app beside it, your default AI writes it. No word of a post asks for a consensus: only this reference does.' }];
// what it says of itself now that it is built: [handle, as it read, as it reads] (registry.reword: only where the ledger still says the first)
const REWORD = [['ModelArena', 'A post answered by several models opens side by side: the answer, tokens, cost and seconds for each. One model can review another\'s answer, and one answer can say where they agree and where they differ.',
  'A post answered by several models opens side by side: the answer, tokens, cost and seconds for each, with the names hidden until you pick the best if you choose. Reference AI Review and one model checks another\'s answer; reference AI Consensus and one answer says where they agree and where they differ.']];

// what each does, in the line the New Note window says under its name, before the rest of what it is (22 December 2026; harness.js, GLANCE)
for (const [c, line] of [[COMMANDS[0], 'Another AI checks the answer you reply to, and lists what it would correct.'], [COMMANDS[1], 'One answer says where the answers you got agree, and where they differ.']]) { const was = c.bio; c.bio = line + '\n' + was; REWORD.push([c.handle, was, c.bio]); }
const SPEC = { users: COMMANDS.map((c, i) => ({ ...c, under: [['AICommands', 12 + i]] })),
  place: [['apps', 'ModelArena', null, null], ['InputsNothing', 'ModelArena', null, null], ['RequireMemberApps', 'ModelArena', null, null]] };

/* ---------- what needs no ledger ---------- */
// What a model is told when a note asks for a review or a consensus
const reviewText = a => skill('ReviewAnAnswer', { answer: a.hashtag, by: a.by });
const consensusText = (question, answers) => skill('FindWhereAnswersAgree', { question, count: answers.length, answers: answers.map(a => ({ answer: a.hashtag, by: a.by, words: String(a.text || '').slice(0, MOST.each) })) });
// An answer's own words: without the lines at its foot that only reference (what it answers, who asked, what it took, what it was told).
// A post is referenced there alone on its line; a user may carry a value
function wordsOf(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n'); let end = lines.length;
  while (end > 1 && (!lines[end - 1].trim() || /^[^\sA-Za-z0-9@#]{0,2}(#[A-Za-z0-9_]+|@[A-Za-z0-9_]+(\s.*)?)$/.test(lines[end - 1].trim()))) end--;
  return lines.slice(0, end).join('\n').trim();
}
// The answers of one question in the order they are shown with their names hidden: the same order every time for the same
// question, and not the order they were written in (who answers first is often known)
function blindOrder(ids, seed) {
  const key = id => { let h = 2166136261; for (const c of String(N(seed) || 0) + ':' + String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  return [...ids].sort((a, b) => key(a) - key(b) || N(a) - N(b));
}
// answers grouped by the post they answer: only a post two models or more answered is an arena
function arenasOf(answers) {
  const by = new Map();
  for (const a of answers) if (a.question) { if (!by.has(a.question)) by.set(a.question, []); by.get(a.question).push(a); }
  return [...by.entries()].filter(([, list]) => new Set(list.map(a => a.version.handle)).size >= 2).map(([question, list]) => ({ question, answers: list }));
}
const costOf = list => { const out = {}; for (const a of list) for (const [k, v] of Object.entries(a.cost || {})) out[k] = Math.round(((out[k] || 0) + N(v)) * 1e6) / 1e6; return out; };

module.exports = ({ q, pub, ai, log = () => {} }) => {
  const { Say } = pub;
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const titleOf = async (me, tags) => { const rows = tags.length ? await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE hashtag = ANY($1::text[])`, [tags]) : [], out = new Map();
    for (const r of rows) { const words = await ai.readAs(r, me); out.set(r.hashtag, { id: N(r.id), title: words === null ? '' : String(words).split('\n')[0].replace(/[@#]/g, '').trim().slice(0, MOST.title), text: words === null ? '' : wordsOf(words) }); }
    return out; };
  // The posts several models answered for this member, the newest first; or one of them, its answers side by side
  async function page(site, me, post = '') {
    mayUse(me);
    const at = await idsOf(q, Object.values(BORN)), ids = Object.fromEntries(Object.entries(BORN).map(([k, b]) => [k, N(at[b.toLowerCase()]) || 0]));
    const [app] = ids.app ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about FROM mench.users WHERE id = $1`, [ids.app]) : [];
    const cmds = (ids.review || ids.consensus) ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [[ids.review, ids.consensus].filter(Boolean)]) : [];
    const cmd = k => { const u = cmds.find(x => N(x.id) === ids[k]); return u ? { handle: u.handle, name: u.name } : null; };
    const t = await ai.traces(me, {}, MOST.read).catch(() => ({ answers: [] })), arenas = arenasOf(t.answers || []);
    const base = { ok: true, app: app || { handle: BORN.app, name: BORN.app, about: '' }, commands: { review: cmd('review'), consensus: cmd('consensus') } };
    if (post) {
      const tag = String(post).replace(/^#/, '').toLowerCase(), a = arenas.find(x => x.question.toLowerCase() === tag);
      if (!a) throw new Say(Sx('SayThatIsNotAPostSeveralModelsAnsweredForYou', "That is not a post several models answered for you"));
      const names = await titleOf(me, [a.question, ...a.answers.map(x => x.post)]), head = names.get(a.question) || { id: 0, title: '', text: '' };
      const order = blindOrder(a.answers.map(x => x.post), head.id), picked = a.answers.some(x => x.best);
      return { ...base, one: { question: a.question, title: head.title, text: head.text.slice(0, 1200), picked, cost: costOf(a.answers),
        answers: order.map(tagOf => a.answers.find(x => x.post === tagOf)).map(x => { const n = names.get(x.post) || { text: '' };
          return { post: x.post, version: x.version, app: x.app, best: !!x.best, input: N(x.input) || 0, output: N(x.output) || 0, seconds: N(x.seconds) || 0, cost: x.cost || {}, text: n.text.slice(0, MOST.shown), more: n.text.length > MOST.shown }; }) } };
    }
    const shown = arenas.slice(0, MOST.list), names = await titleOf(me, shown.map(a => a.question));
    return { ...base, list: shown.map(a => ({ question: a.question, title: (names.get(a.question) || {}).title || '', models: [...new Set(a.answers.map(x => x.version.name))], answers: a.answers.length, cost: costOf(a.answers), picked: a.answers.some(x => x.best), at: a.answers[0].at })) };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const t = await ai.traces(me, {}, MOST.read).catch(() => ({ answers: [] })); return arenasOf(t.answers || []).length; };
  return { page, count, MOST };
};
Object.assign(module.exports, { SPEC, REWORD, BORN, ASKS, COMMANDS, MOST, reviewText, consensusText, wordsOf, blindOrder, arenasOf, costOf });
