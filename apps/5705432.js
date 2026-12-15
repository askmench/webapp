// @ts-check
// App 5705432 on mench.com: Auto (@Auto), as it was named on 15 December 2026. Until then this file was route.js.
// @Auto: which model answers a post, chosen by fixed rules, with no AI and no tokens (Shervin, 10 December 2026: "reroute
// prompts based on different factors to optimize the user's cost, while not making them dependent on any one given model").
//
// Nothing here reads the ledger or asks a service: ai.js hands these rules what the ledger holds (the versions a member's
// keys can use, each with its price under @InputPrice and @OutputPrice and its score as All Models adds it up) and what
// the post is (its words, what it shows, the tree it starts, whether it acts through a connection), and is handed back
// one model and the reason, which the answer says on its own post.
//
//   weight    a post is light, standard or heavy, by the AI command it references, else by what it is: its size, its tree, what it shows (weigh)
//   needs     what it asks for that only some services do: watching a video, making a picture or a video, the web (needs)
//   the rule  among the models that can do what it needs and have a price, the lowest cost one whose score is at least a
//             share of the best: 60% for a light post, 85% for a standard one, 97% for a heavy one (Balanced). Lowest
//             Cost leaves the score out; Best Quality takes the best, the cheaper of equals (choose)
//   cost      what one answer is taken to cost: the tokens of the question, counted from its length, and the tokens an
//             answer of its weight usually writes, at the model's own prices (estimate, costOf)
'use strict';
const N = Number;
const SHARE = { light: 0.6, standard: 0.85, heavy: 0.97 };    // how near the best score a model must be, for a post of each weight
const WRITES = { light: 400, standard: 900, heavy: 1800 };    // the output tokens an answer of each weight is taken to write
const RULES = 1100, EACH_FILE = 1000;                         // the tokens the protocol's rules take before any question, and a picture

// What a post asks for. Until 13 December 2026 this was read from its words: "draw" or "make a video" kept the choice to
// the models that can, and "latest", "today" or "price of" to those that search the web. Shervin, that day: "Every time
// you have done this assignment of a logic to a keyword or a phrase without indicating it as a Mench user ... create new
// users to identify that logic." So a need is said by an AI command the post references (harness.js: @MakePicture,
// @MakeVideo, @WebSearch), handed here as `asks`, and no word is read. `videos`: how many the post shows, which is
// what it shows and not what it says. `admin`: the web is an administrator's, for now.
function needs(asks, { videos = 0, admin = false } = {}) {
  const a = asks && typeof asks === 'object' ? asks : {};      // (words handed here by an older caller ask for nothing)
  return { video: videos > 0, draws: !!a.draws, films: !!a.films, web: !!admin && !!a.web };
}

// How heavy a post is. Until 13 December 2026 words decided part of it: two such as analyze, compare or strategy made a
// post heavy, and a short ask to translate or summarize made it light. Now a post says so itself, by the AI command it
// references: @DeepThinking makes it heavy and @QuickAnswer makes it light (`deep`, `quick`), whatever else is true of
// it, and @DeepThinking where it references both. Where it references neither, only what the post is decides: heavy when
// it acts through a connection, starts a tree of six posts or more, runs past 6,000 characters, shows a video or holds
// code (a fence, or a line of a program: its marks, which are no words of the writer's); light when it is short, shows
// nothing, starts no tree and answers no thread; standard otherwise.
const CODE = /```|^\s*(?:function\b|class\b|def\b|import\b|SELECT\b|const\b|let\b|var\b|#include\b|public\b|private\b).*[({;:]\s*$/m;
function weigh({ text = '', chars = null, files = 0, videos = 0, tree = 0, thread = 0, acts = false, deep = false, quick = false } = {}) {
  const t = String(text || ''), size = chars === null ? t.length : N(chars) || 0;
  // why: which test decided, as a word ai.js says in the ledger's own text for it
  if (deep) return { weight: 'heavy', why: 'deep' };
  if (quick) return { weight: 'light', why: 'quick' };
  const why = acts ? 'acts' : tree >= 6 ? 'tree' : size >= 6000 ? 'long' : videos > 0 ? 'video' : CODE.test(t) ? 'code' : '';
  if (why) return { weight: 'heavy', why };
  if (!files && !tree && !thread && size <= 400) return { weight: 'light', why: 'short' };
  return { weight: 'standard', why: '' };
}

// The tokens one answer is taken to use: the rules, the question by its length (four characters a token), what it shows, and what an answer of its weight writes.
const estimate = (weight, chars, files = 0) => ({ input: RULES + Math.ceil((N(chars) || 0) / 4) + (N(files) || 0) * EACH_FILE, output: WRITES[weight] || WRITES.standard });
// What that costs at a model's prices (dollars a million tokens): null where it has none.
const costOf = (price, est) => price && Number.isFinite(N(price.input)) && Number.isFinite(N(price.output)) ? (est.input * N(price.input) + est.output * N(price.output)) / 1e6 : null;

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
// `picksFor`, the kind of post those picks were made on, when they are for one kind). The model picked most often is
// chosen, the better scored of equals; where none of the candidates was ever picked, Balanced chooses, and says so.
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
  else { share = SHARE[weight] || SHARE.standard; const ok = pool.filter(c => c.rate >= best * share - 1e-9); within = ok.length; pick = ok.slice().sort(cheaper)[0]; }
  return { pick, policy: picked ? 'picks' : policy, weight, share, among: pool.length, within, cost: pick.cost, kept, priced, ...(picked ? { picked } : {}), ...(capped ? { capped } : {}) };
}

// The kind of post a hashtag names: its first word ("FindReliableCleanerYaletown" is Find, "HowLongToBoilAnEgg" is How).
const kindOf = hashtag => { const m = /^[A-Z]?[a-z]+|^[A-Z]+(?![a-z])|^\d+/.exec(String(hashtag || '')); return m ? m[0][0].toUpperCase() + m[0].slice(1).toLowerCase() : ''; };

module.exports = { needs, weigh, estimate, costOf, choose, scored, kindOf, SHARE, WRITES };
