// App 7694832 on mench.com: Model Arena (@ModelArena).
'use strict';
// Model Arena: "An intent answered by several models opens side by side: answer, tokens, cost and seconds for each, with
// names hidden until you pick if you choose. Two commands: AI Review (one model checks another's answer) and AI Consensus
// (one answer says where they agree and differ)."
//
// The arena itself asks no model anything and writes nothing: it reads what the ledger holds already. Every answer is an
// intent by the exact version that wrote it, with what it took on lines of its own (apps/3895805.costs.js, traces), and the answer a member
// picks as the best is the link @BestAnswer that AI Usage and @Auto read too (apps/3895805.costs.js, pickBest).
//
// On the ledger:
//   @AIReview       a command (an entity under @AICommands). Referenced in a reply to an answer, the AI app referenced beside
//                   it (the member's Default AI when none is) checks that answer in place of answering anew.
//   @AIConsensus    a command. Referenced in a reply to an intent several models answered, or to one of those answers, the
//                   AI app referenced beside it writes one answer that says where they agree and where they differ.
// Either is asked by an intent its member publishes, as any answer is: with their own key, within their budget and their
// guardrails, and written on the ledger with what it took. No word of an intent asks for either: only the reference does.
//
// Check This Answer (@CheckAnswer, in an intent's dropdown and under an answer): one press of whoever an answer was written for has a model of another maker check
// it (ai.js, checkAnswer). No reply is written in the member's name: the check is the model's own intent under the answer, and references @AIReview, which is
// how it is known. Each idea of it begins with the words it is about, in quotation marks, and those are marked in the answer (checksOf).
// The model whose answer is replied to is not asked beside the command (it would be reviewing itself), unless the intent
// references its AI app.
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const skill = require('../skills').reads({ ReviewAnAnswer: { needs: 'answer', may: 'by' }, CheckAnAnswer: { needs: 'answer', may: 'by' }, FindWhereAnswersAgree: { needs: 'question', may: 'count', lists: { answers: 'answer, by?, words' } } });      // what a model is told, as the ledger has it
const { idsOf } = require('../born');

const N = Number;
const BORN = { app: 'ModelArena', review: 'AIReview', consensus: 'AIConsensus' };
const ASKS = { aireview: 'review', aiconsensus: 'consensus' };      // what ai.js is told an intent asks, by the handle each command was born with (as harness.ASKS)
const MOST = require('../numbers')({ answers: 'AnswersComparedAtOnce', each: 'CharactersReviewedOfAnAnswer', shown: 'CharactersShownOfAnAnswer', list: 'ComparisonsListed',
  read: 'AnswersReadForComparisons', title: 'CharactersInTheTitleOfAComparison' });

/* ---------- what needs no ledger ---------- */
// What a model is told when an intent asks for a review or a consensus
const reviewText = a => skill('ReviewAnAnswer', { answer: a.hashtag, by: a.by });
const checkText = a => skill('CheckAnAnswer', { answer: a.hashtag, by: a.by });
const consensusText = (question, answers) => skill('FindWhereAnswersAgree', { question, count: answers.length, answers: answers.map(a => ({ answer: a.hashtag, by: a.by, words: String(a.text || '').slice(0, MOST.each) })) });
// An answer's own words: without the lines at its foot that only reference (what it answers, who asked, what it took, what it
// was told).
// An intent is referenced there alone on its line; an entity may carry a value
function wordsOf(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n'); let end = lines.length;
  while (end > 1 && (!lines[end - 1].trim() || /^[^\sA-Za-z0-9@#]{0,2}(#[A-Za-z0-9_]+|@[A-Za-z0-9_]+(\s.*)?)$/.test(lines[end - 1].trim()))) end--;
  return lines.slice(0, end).join('\n').trim();
}
// Who made a model, in small letters: OpenRouter and a service of a member's own say it before the model's name ("anthropic/claude-opus-5.6")
const makerOf = (app, model) => { const m = /^~?([\w.-]+)\//.exec(String(model || '')); return String(m ? m[1] : (app && app.service && app.service.who) || (app && app.handle) || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace('metallama', 'meta'); };
// The words of the answer that an idea of a check is about: what it quotes first, in quotation marks of any kind
function quoteOf(text) { const m = /[\u201c\u201e\u00ab]\s*([^\u201c\u201d\u201e\u00ab\u00bb]{3,200}?)\s*[\u201d\u201c\u00bb]|"([^"\n]{3,200})"/.exec(String(text || '')); return m ? (m[1] || m[2]).trim().replace(/^[.\u2026\s]+|[.\u2026\s]+$/g, '') : ''; }
// The answers of one question in the order they are shown with their names hidden: the same order every time for the same
// question, and not the order they were written in (who answers first is often known)
function blindOrder(ids, seed) {
  const key = id => { let h = 2166136261; for (const c of String(N(seed) || 0) + ':' + String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  return [...ids].sort((a, b) => key(a) - key(b) || N(a) - N(b));
}
// answers grouped by the intent they answer: only an intent two models or more answered is an arena
function arenasOf(answers) {
  const by = new Map();
  for (const a of answers) if (a.question) { if (!by.has(a.question)) by.set(a.question, []); by.get(a.question).push(a); }
  return [...by.entries()].filter(([, list]) => new Set(list.map(a => a.version.handle)).size >= 2).map(([question, list]) => ({ question, answers: list }));
}
const costOf = list => { const out = {}; for (const a of list) for (const [k, v] of Object.entries(a.cost || {})) out[k] = Math.round(((out[k] || 0) + N(v)) * 1e6) / 1e6; return out; };

module.exports = ({ q, pub, ai, log = () => {} }) => {
  const { Say } = pub;
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const titleOf = async (me, tags) => { const rows = tags.length ? await q(`SELECT id, hashtag, body, creator FROM mench.intents WHERE hashtag = ANY($1::text[])`, [tags]) : [], out = new Map();
    for (const r of rows) { const words = await ai.readAs(r, me); out.set(r.hashtag, { id: N(r.id), title: words === null ? '' : String(words).split('\n')[0].replace(/[@#]/g, '').trim().slice(0, MOST.title), text: words === null ? '' : wordsOf(words) }); }
    return out; };
  // The intents several models answered for this member, the newest first; or one of them, its answers side by side
  async function page(site, me, intent = '') {
    mayUse(me);
    const at = await idsOf(q, Object.values(BORN)), ids = Object.fromEntries(Object.entries(BORN).map(([k, b]) => [k, N(at[b.toLowerCase()]) || 0]));
    const [app] = ids.app ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about FROM mench.entities WHERE id = $1`, [ids.app]) : [];
    const cmds = (ids.review || ids.consensus) ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.entities WHERE id = ANY($1::bigint[])`, [[ids.review, ids.consensus].filter(Boolean)]) : [];
    const cmd = k => { const u = cmds.find(x => N(x.id) === ids[k]); return u ? { handle: u.handle, name: u.name } : null; };
    const t = await ai.traces(me, {}, MOST.read).catch(() => ({ answers: [] })), arenas = arenasOf(t.answers || []);
    const base = { ok: true, app: app || { handle: BORN.app, name: BORN.app, about: '' }, commands: { review: cmd('review'), consensus: cmd('consensus') } };
    if (intent) {
      const tag = String(intent).replace(/^#/, '').toLowerCase(), a = arenas.find(x => x.question.toLowerCase() === tag);
      if (!a) throw new Say(Sx('SayThatIsNotAnIntentSeveralModelsAnsweredForYou', "That is not {an intent} several {models} answered for you"));
      const names = await titleOf(me, [a.question, ...a.answers.map(x => x.intent)]), head = names.get(a.question) || { id: 0, title: '', text: '' };
      const order = blindOrder(a.answers.map(x => x.intent), head.id), picked = a.answers.some(x => x.best);
      return { ...base, one: { question: a.question, title: head.title, text: head.text.slice(0, 1200), picked, cost:
      costOf(a.answers),
        answers: order.map(tagOf => a.answers.find(x => x.intent === tagOf)).map(x => { const n = names.get(x.intent) || { text: '' };
          return { intent: x.intent, version: x.version, app: x.app, best: !!x.best, input: N(x.input) || 0, output: N(x.output) || 0, seconds: N(x.seconds) || 0, cost: x.cost || {}, text: n.text.slice(0, MOST.shown), more: n.text.length > MOST.shown }; }) } };
    }
    const shown = arenas.slice(0, MOST.list), names = await titleOf(me, shown.map(a => a.question));
    return { ...base, list: shown.map(a => ({ question: a.question, title: (names.get(a.question) || {}).title || '', models: [...new Set(a.answers.map(x => x.version.name))], answers: a.answers.length, cost: costOf(a.answers), picked: a.answers.some(x => x.best), at: a.answers[0].at })) };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const t = await ai.traces(me, {}, MOST.read).catch(() => ({ answers: [] })); return arenasOf(t.answers || []).length; };
  return { page, count, MOST };
};
Object.assign(module.exports, { BORN, ASKS, MOST, reviewText, checkText, quoteOf, makerOf, consensusText, wordsOf, blindOrder, arenasOf, costOf });
