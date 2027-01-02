// @ts-check
// App 5705432 on mench.com: Auto (@Auto).
// @Auto: which model answers an intent, chosen by fixed rules, with no AI and no tokens.
//
// Nothing here reads Mench or asks a service: apps/3467924.js hands these rules what Mench holds (the versions a member's
// keys can use, each with its price under @InputPrice and @OutputPrice and its score as All Models adds it up) and what
// the intent is (its words, what it shows, the tree it starts, whether it acts through a connection), and is handed back
// one model and the reason, which the answer says on its own intent.
//
//   weight    an intent is light, standard or heavy, by the AI command it references, else by what it is: its size, its tree, what it shows (weigh)
//   needs     what it asks for that only some services do: watching a video, making a picture or a video, the web (needs)
//   the rule  among the models that can do what it needs and have a price, the lowest cost one whose score is at least a
//             share of the best: 60% for a light intent, 85% for a standard one, 97% for a heavy one (Balanced). Lowest
//             Cost leaves the score out; Best Quality takes the best, the cheaper of equals (choose)
//   cost      what one answer is taken to cost, at the model's own prices (estimate, costOf): the tokens of the question, counted from its
//             length, with what this model is sent before it and what it writes, by its last answers here (`base` and `writes` of its price). For a
//             model with none, what an answer of its weight usually takes
'use strict';
const N = Number;
const SHARE = require('../numbers')({ light: ['PercentOfTheBestForALightIntent', 0.01], standard: ['PercentOfTheBestForAUsualIntent', 0.01],
  heavy: ['PercentOfTheBestForAHeavyIntent', 0.01] });    // how near the best score a model must be, for an intent of each weight
const WRITES = require('../numbers')({ light: 'TokensALightAnswerWrites', standard: 'TokensAUsualAnswerWrites', heavy: 'TokensAHeavyAnswerWrites' });    // the output tokens an answer of each weight is taken to write
const WEIGHS = require('../numbers')({ tree: 'IntentsOfAHeavyTree', long: 'CharactersOfAHeavyIntent', short: 'CharactersOfALightIntent' });     // from how many intents on a tree, and from how many characters on a text, is heavy, and up to how many it is light
const TAKES = require('../numbers')({ rules: 'TokensTheRulesTake', file: 'TokensAPictureTakes' });                         // the tokens the protocol's rules take before any question, and a picture

// What an intent asks for. No word of it is read for that: a need is said by an AI command the intent references (apps/5705434.js:
// @MakePicture, @MakeVideo, @WebSearch), handed here as `asks`, and no word is read. `videos`: how many the intent shows,
// which is what it shows and not what it says.
function needs(asks, { videos = 0 } = {}) {
  const a = asks && typeof asks === 'object' ? asks : {};      // (words handed here by an older caller ask for nothing)
  return { video: videos > 0, draws: !!a.draws, films: !!a.films, web: !!a.web };
}

// How heavy an intent is. No word of it decides. Now an intent says so itself, by the AI command it references: @DeepThinking
// makes it heavy and @QuickAnswer makes it light (`deep`, `quick`), whatever else is true of it, and @DeepThinking where
// it references both. Where it references neither, only what the intent is decides: heavy when it acts through a
// connection, starts a tree of as many intents as @IntentsOfAHeavyTree or more, is as long as @CharactersOfAHeavyIntent, shows a video or holds code (a fence, or a
// line of a program: its marks, which are no words of the writer's); light when it is short, shows nothing, starts no
// tree and answers no thread; standard otherwise.
const CODE = /```|^\s*(?:function\b|class\b|def\b|import\b|SELECT\b|const\b|let\b|var\b|#include\b|public\b|private\b).*[({;:]\s*$/m;
function weigh({ text = '', chars = null, files = 0, videos = 0, tree = 0, thread = 0, acts = false, deep = false, quick = false } = {}) {
  const t = String(text || ''), size = chars === null ? t.length : N(chars) || 0;
  // why: which test decided, as a word apps/3467924.js says in Mench's own text for it
  if (deep) return { weight: 'heavy', why: 'deep' };
  if (quick) return { weight: 'light', why: 'quick' };
  const why = acts ? 'acts' : tree >= WEIGHS.tree ? 'tree' : size >= WEIGHS.long ? 'long' : videos > 0 ? 'video' : CODE.test(t) ? 'code' : '';
  if (why) return { weight: 'heavy', why };
  if (!files && !tree && !thread && size <= WEIGHS.short) return { weight: 'light', why: 'short' };
  return { weight: 'standard', why: '' };
}

// The weight whose share of the best is nearest this one: what somebody asked for by its share ("60" beside an AI feature) is taken to write as an intent of that weight does
const nearest = share => /** @type {['light', 'standard', 'heavy']} */ (['light', 'standard', 'heavy']).slice().sort((a, b) => Math.abs(SHARE[a] - share) - Math.abs(SHARE[b] - share))[0];
// The tokens one answer is taken to use: the rules, the question by its length (four characters a token), what it shows, and what an answer of its weight writes.
// `asks`: the question without the rules. `more`: how many times what it usually writes a heavy one does.
function estimate(weight, chars, files = 0) {
  if (typeof weight === 'number') weight = nearest(weight);
  const asks = Math.ceil((N(chars) || 0) / 4) + (N(files) || 0) * TAKES.file;
  return { input: TAKES.rules + asks, output: WRITES[weight] || WRITES.standard, asks, more: weight === 'heavy' ? WRITES.heavy / WRITES.standard : 1 };
}
// What a model reads of it in its own tokens. Its maker may count more tokens in the same text than one for every four characters: `per`, how many characters one of its tokens is (@CharactersPerToken on Mench).
// `base`: what it was sent before a word of the question, as its last answers here say: the rules, and what its maker adds for its tools.
const reads = (price, est) => { const { per = 4, base = 0 } = price || {}, by = 4 / (N(per) || 4); return Math.ceil(base && est.asks !== undefined ? base + est.asks * by : est.input * by); };
// what it writes, its thinking included: by its last answers here, else what an answer of this weight usually does
const writes = (price, est) => Math.round(price && price.writes ? price.writes * (est.more || 1) : est.output);
// What that costs at a model's prices (dollars a million tokens): null where it has none.
const costOf = (price, est) => price && Number.isFinite(N(price.input)) && Number.isFinite(N(price.output)) ? (reads(price, est) * N(price.input) + writes(price, est) * N(price.output)) / 1e6 : null;
/* What each model's answers took, by its last `most` ones on Mench: Map(model → { base, writes }). rows: [{ model, input, output }], an answer each, the newest first. `base` is the least
   any of its questions came to, `writes` the mean of the half between the shortest and the longest: one that is very long says nothing of the next. A model with fewer than three has none */
function took(rows, most = Infinity) {
  const by = new Map(), out = new Map();
  for (const r of rows) if (N(r.input) > 0 && N(r.output) > 0) { const list = by.get(r.model) || []; if (list.length < most) list.push(r); by.set(r.model, list); }
  for (const [model, list] of by) if (list.length > 2) {
    const wrote = list.map(r => N(r.output)).sort((a, b) => a - b).slice(Math.floor(list.length / 4), Math.ceil(list.length * 3 / 4));
    out.set(model, { base: Math.min(...list.map(r => N(r.input))), writes: Math.round(wrote.reduce((t, x) => t + x, 0) / wrote.length) });
  }
  return out;
}

// A model with no score yet is taken to be as good as the scored model nearest its price (of its own app first); where
// nothing is scored, the dearer a model writes, the better it is taken to be.
function scored(cands) {
  const known = cands.filter(c => c.score !== null && c.score !== undefined && c.price), top = Math.max(0, ...cands.filter(c => c.price).map(c => N(c.price.output)));
  return cands.map(c => {
    if (c.score !== null && c.score !== undefined) return { ...c, rate: N(c.score), guessed: false };
    if (!c.price) return { ...c, rate: 0, guessed: true };
    const near = (known.filter(k => k.app === c.app).length ? known.filter(k => k.app === c.app) : known).slice().sort((a, b) => Math.abs(Math.log((N(a.price.output) + 0.01) / (N(c.price.output) + 0.01))) - Math.abs(Math.log((N(b.price.output) + 0.01) / (N(c.price.output) + 0.01))))[0];
    return { ...c, rate: near ? N(near.score) : top > 0 ? Math.round(Math.log(1 + N(c.price.output)) / Math.log(1 + top) * 1000) / 10 : 0, guessed: true };
  });
}

// Choose one. cands: [{ id, app, name, price: { input, output } | null, score, video, draws, films, web }] (id: anything that
// tells them apart; app: whose it is). Returns { pick, policy, weight, share, among, within, cost, kept: [what was needed
// and found], priced } or null when there is nobody to choose.
// `picks` (My Picks): how often the member picked each candidate's answer as the best ({ candidate id → times }, and
// `picksFor`, the kind of intent those picks were made on, when they are for one kind). The model picked most often is
// chosen, the better scored of equals; where none of the candidates was ever picked, Balanced chooses, and says so.
// `weight` may be the share of the best itself (0.6), where that is what is asked for: an AI feature (apps/3895805.js).
// `cap` (the member's budget for one answer, in dollars): the models this answer is taken to cost more at are left out
// before anything is chosen. Where every one of them costs more, nothing is chosen: { pick: null, capped: { cap, least } }.
// A model with no price cannot be checked, and stays.
function choose(cands, { policy = 'balanced', weight = 'standard', need = {}, est = estimate('standard', 0), picks = null, picksFor = '', cap = null } = {}) {
  let pool = (cands || []).slice();
  if (!pool.length) return null;
  const kept = [];
  for (const k of ['video', 'films', 'draws', 'web', 'code']) if (need[k] && pool.some(c => c[k])) { pool = pool.filter(c => c[k]); kept.push(k); }      // what only some can do narrows the choice, where one of them can
  const priced = pool.some(c => c.price);
  if (priced) pool = pool.filter(c => c.price);               // a model with no price is not chosen while a priced one can answer
  pool = scored(pool).map(c => ({ ...c, cost: costOf(c.price, est) }));
  let capped = null;
  if (N(cap) > 0) {
    const under = pool.filter(c => c.cost === null || c.cost <= N(cap));
    if (!under.length) return { pick: null, policy, weight, among: pool.length, kept, priced, capped: { cap: N(cap), least: Math.min(...pool.map(c => c.cost)) } };
    if (under.length < pool.length) capped = { cap: N(cap), out: pool.length - under.length };
    pool = under;
  }
  const cheaper = (a, b) => (a.cost ?? Infinity) - (b.cost ?? Infinity) || b.rate - a.rate, better = (a, b) => b.rate - a.rate || (a.cost ?? Infinity) - (b.cost ?? Infinity);
  const best = Math.max(...pool.map(c => c.rate));
  let pick = null, within = pool.length, share = null;
  let picked = null;
  if (policy === 'picks') {
    const times = c => N((picks && (picks instanceof Map ? picks.get(c.id) : picks[c.id])) || 0), most = Math.max(0, ...pool.map(times));
    if (most > 0) { pick = pool.filter(c => times(c) === most).sort(better)[0]; picked = { times: most, of: pool.reduce((t, c) => t + times(c), 0), kind: picksFor || '' }; }
    else policy = 'balanced';                                // nothing picked yet among these: Balanced chooses
  }
  if (pick) { /* chosen by the member's own picks */ }
  else if (policy === 'lowest') pick = pool.slice().sort(cheaper)[0];
  else if (policy === 'best') pick = pool.slice().sort(better)[0];
  else { share = typeof weight === 'number' ? weight : SHARE[weight] || SHARE.standard; const ok = pool.filter(c => c.rate >= best * share - 1e-9); within = ok.length; pick = ok.slice().sort(cheaper)[0]; }
  return { pick, policy: picked ? 'picks' : policy, weight, share, among: pool.length, within, cost: pick.cost, kept, priced, ...(picked ? { picked } : {}), ...(capped ? { capped } : {}) };
}

// The kind of intent a hashtag names: its first word ("FindReliableCleanerYaletown" is Find, "HowLongToBoilAnEgg" is How).
const kindOf = hashtag => { const m = /^[A-Z]?[a-z]+|^[A-Z]+(?![a-z])|^\d+/.exec(String(hashtag || '')); return m ? m[0][0].toUpperCase() + m[0].slice(1).toLowerCase() : ''; };

module.exports = { needs, weigh, nearest, estimate, reads, writes, costOf, took, choose, scored, kindOf, SHARE, WRITES };
