// AI apps: a member's own connection to an AI, and the answers it gives on the ledger.
//
// The AI apps are the users the ledger lists under @AIApps. A member follows one like any user. A member who also gives
// it an API key of their own has a connected follow: the Follow link carries the key as its value, a private value of that
// member's key, so the ledger holds it and nobody reads it. With no value the link is a plain follow again.
//
//   Follow   user_in = the AI app, user_out = the member, value = { k: the key, m: the model chosen }, a private value
//
// When a member publishes a post that references an AI app they are connected to (or one exact model of it, by the user
// that stands for that model), the server asks that AI with the member's key. The AI is shown the post as it reads, the
// photos and videos it holds, and the users and posts on Mench that bear on it, and is told the Mench protocol: what a
// post is, how a post refers to users and posts, and which kinds of link it may write. It answers in that protocol, and
// its answer is published as posts written by the user that stands for the exact model:
//
//   a lead post     the answer in a line and a few sentences: a public reply to the post that asked, which leads on to
//   idea posts      one post per idea, each about a single thing, referring to the users and posts it draws on
//
// So every AI's answer to the same post has the same shape, and the answers can be read, walked and compared side by side.
// The answer keeps the post's own limits: each of its posts carries the same restrictions as the post that asked, and
// names the member who asked with an "Admin User" link, so they can read what was answered for them. The key is used
// for nothing else, is never sent to a browser, and is never logged.
'use strict';
const often = require('./often');
const together = require('./together');
const { made } = require('./memory');
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const givenTo = require('./given');                    // whom the work of a note is given to
// where nobody says who reads what (a test with no ledger): an answer is everybody's, and no note is told
const OPEN_TO_ALL = { everyone: async () => ({ open: true }), tells: async () => new Set(), limitsOf: async () => new Map(), due: async () => [] };
const teams = require('./teams');                      // who opens a team, and which teams are above one
const { BORN, idsOf } = require('./born');                      // users this file knows by name are found by the handles they were born with
const stream = require('./stream');                            // an answer read while its maker writes it
const { means } = require('./theirwords');              // what a maker's words mean here: out of credit, asked too often, a small version
const arenaRules = require('./apps/7694832');      // Model Arena: what a model is told when a post asks for a review or a consensus
// What a model is told stands in no file: each instruction is a skill on the ledger, read from memory by the hashtag it was
// born with (skills.js). What is said here is what each has to hold: the values this file fills in, and the names it reads
// the reply by.
const skill = require('./skills').reads({
  AnswerANoteInIdeas: { needs: 'ai, model, member, mention, reply, opposing, next', may: 'most ideas, most references, pictures, videos, least seconds, most seconds, usual seconds', holds: ['"language"', '"title"', '"summary"', '"ideas"', '"text"', '"pictures"', '"videos"', '"prompt"', '"caption"', '"idea"', '"seconds"'] },
  ShowAnAIAllANoteAsks: { needs: 'role, review, note, member, words, memory, thread, tree, together, loop, files, sources, notes, context', may: 'tree shows' },
  ShowAConversationFromItsFirstNote: { lists: { notes: 'note, by, answers?, you?, short?, gap?, hidden?, words, parts?, about?', 'notes.ideas': 'idea, says' }, may: 'files' },
  GoOnWithAConversation: { may: 'about' },
  MakeOnlyWhatAReplyAsksFor: { needs: 'made', may: 'pictures, videos', holds: ['"from"', '"change"', '"extend"'] },
  ReadATreeAsDecisions: { needs: 'tree', may: 'count, levels, short, cut, most' },
  SayWhatAnAICannotSee: { lines: { photo: '', 'photo by address': '', 'photo not shown': '', 'voice note': '', video: '', 'video too large': '', 'video not read': '', 'video in frames': 'length?, count, times', 'video not shown': '', 'note met again': 'place', 'note limited': '', 'note shows': 'files', fact: 'by' } },
  SearchTheWebForWhatIsCurrent: {}, RunCodeToBeExact: {},
  AnswerTheWayANoteAsks: { may: 'member', lists: { asks: 'name, says' } },
  TranslateANoteFaithfully: { needs: 'language, words', may: 'ai, model, member, note', holds: ['"title"', '"text"'], both: true },
  MakeWhatANoteDescribes: { needs: 'words', may: 'before, video, tree' },
  TryWhetherAModelAnswers: { both: true },
  ListTheThingsToRank: { may: 'others, asked, most things, name length, facts length', holds: ['"things"', '"name"', '"about"', '"facts"', '"title"', '"summary"'] },
  GatherTheFactsToRankBy: { needs: 'things', may: 'others, asked, count, facts length', holds: ['"things"', '"handle"', '"facts"', '"ranked"'], both: true },
  RankTheSameThings: { needs: 'things', may: 'list', holds: ['"ranks"'], both: true },
  SumUpEveryRanking: { may: 'orders, count, list', lists: { things: 'handle, place?, name?, facts?, mean?, ranks', said: 'by, note?, words' }, both: true },
  DrawATeamsAnswersTogether: { lists: { parts: 'n?, part, title?, by, answer, words' }, may: 'missing, total' },
  DoOneStepOfAWorkflow: { needs: 'words', may: 'workflow, title, member, total, n, step', lists: { done: 'n?, step?, title?, by?, answer, words' } },
  FindWhatADraftNames: { needs: 'words, files', may: 'most things, name length, facts length', holds: ['"things"', '"name"', '"about"', '"facts"'], both: true },
});
const route = require('./apps/5705432'), harness = require('./harness'), outbound = require('./outbound'), guardRules = require('./guard'), ranking = require('./rank'), replying = require('./replies'), commands = require('./commands'), talks = require('./conversation');      // the harness: @Auto's rules, and the users a member's choices are kept under

const ASKED = 'asked, with their own key';                  // what the line that names the asker says, on every post of an answer
// Shared keys. When the key of a connection shared with a workspace paid, the asker's line says so, a second line
// names the member whose key it is, and the cost is theirs: every sum of what a member's answers cost counts the posts
// that name them with either of PAYS. A third kind of line names who an answer is for (a workspace, a listing, an
// owner): what AI Usage splits costs by.
const ASKED_SHARED = 'asked, with a shared key', PAID = 'paid, with a key they share', BILLED = 'is billed for this answer';
const PAYS = [ASKED, PAID], ASKS = [ASKED, ASKED_SHARED];
const MAKES = { allphotoagents: 'image', allvideoagents: 'video' };      // the two agents that make instead of answering, by the handles they were born with
const AI_APPS = 3467924, SINGLE = 33331, ALL = 3467947, EVERY = 'allmodels', FOLLOW = 3453406, MENTION_KIND = 'mentions', INCLUDE = 4230, USER = 12274, VOID = 44395, N = Number;
// the kinds of link an AI may write in its answer, by their ids on the ledger: Mention, Repost (leads to), Public Reply,
// Community Notes. Restrictions, automations and reports are for members to write, not for an answer.
const AI_LINKS = [31835, 4228, 31834, 42337];
const GRANT = 3453361, REPLY = 31834, NEXT = 4228, PLACED = [4230, 41011];        // "Admin User": names who may open a limited post; the public reply; leads to
const MOST_IDEAS = 7, MOST_REFS = 8, MOST_PICTURES = 2, MOST_VIDEOS = 1, MB = 1024 * 1024;
const SECONDS = { least: 2, most: 15, usual: 6 };          // the length of a video an AI asks for, in seconds
const base = (env, or) => String(process.env[env] || or).replace(/\/+$/, '');       // the address of each service; a test points these at a stand-in
const pick = (ids, order) => { for (const re of order) { const hit = ids.find(id => re.test(id)); if (hit) return hit; } return ids[0] || ''; };

// A question that only reads (a key's list of models, how far a video has come) is asked once more when the line fails
// before anything comes back: a connection the service closed while it stood idle fails on its next use, at once, and
// that says nothing about the key (a list that did not arrive was once read as "no model that makes pictures").
// Nothing that writes is ever sent twice, and a service that took too long is not asked again.
async function call(url, { method = 'GET', headers = {}, body, ms = 15000 } = {}) {      // (call0 below is this same function, for a service that is given a caller of its own)
  for (let turn = 0; ; turn++) {
    const stop = new AbortController(); let late = false;
    const timer = setTimeout(() => { late = true; stop.abort(); }, ms);
    try {
      const res = await fetch(url, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined, signal: stop.signal });
      let data = null; try { data = await res.json(); } catch (e) { /* not JSON: the status says enough */ }
      return { status: res.status, data };
    } catch (e) { if (method !== 'GET' || body || late || turn >= 1) return { status: 0, data: null }; }
    finally { clearTimeout(timer); }
  }
}
const call0 = call;
// The room an answer has: what a model may write in all, its thinking and its words together, since every maker counts the
// two as one. With too little of it, a model that thinks before it writes uses it up before a word of its answer stands. A
// member pays for what is used and never for the room. A model that can write less than this says so, and is asked with what
// it can (SMALL)
const ROOM = 16000, SMALL = 6000, WAIT = 600000;
// One long question to a service (stream.js): its answer read as it is written, and what it took known even where it was cut off.
// A service that will not send a stream is asked for its answer whole
const unstreamed = new Set();
async function askLong(url, { headers, body, ms, shape, plain = body, hears }) {
  const at = url.split('?')[0] + ' ' + String(body.model || '');
  if (!unstreamed.has(at)) { const r = await stream.long(url, { headers, body, ms: ms || WAIT, shape, hears }); if (r.status !== 400 || !/stream/i.test(errText(r.data))) return r; if (unstreamed.size > 500) unstreamed.clear(); unstreamed.add(at); }
  return call(url.replace(':streamGenerateContent?alt=sse', ':generateContent'), { method: 'POST', ms: ms || WAIT, headers, body: plain });
}
// whether a service refused a question for the room it asked for: more than this model can write
const roomy = r => r.status === 400 && /max[ _]?(?:completion[ _]|output[ _])?tokens|output tokens/i.test(errText(r.data));
// Whether a key's list of models offers one: by its name, or as a dated or numbered release of it ("claude-opus-5-5-20261001",
// "gemini-4-carbon-001", "-latest"), which the service takes by the plain name too. A longer name is another model:
// "claude-opus-5" is not offered by "claude-opus-5-5".
const has = (offered, model) => offered.some(id => id === model || (id.startsWith(model + '-') && /^(\d{8}|\d{4}-\d{2}-\d{2}|\d{3}|latest)$/.test(id.slice(model.length + 1))));
// A name that is a shortcut, not a model: "gemini-pro-latest", "chatgpt-4o-latest", "gemini-flash-latest" point at whatever
// model their maker puts behind them that day. Mench routes by its own lists, so such a name is never a version of an app
// here: not read as one, not written as one, not answered as.
const GENERIC = model => /(^|[-_.:/])latest($|[-_.:])/i.test(String(model || ''));
// Models their maker shut down, by the day it did: taken off every app's lists at a start as shortcuts are, and never added
// again by the daily look for new models. The user stays where it wrote answers.
const RETIRED = { 'gpt-3.5-turbo': '2026-10-23' };
const OFF = model => GENERIC(model) || Object.prototype.hasOwnProperty.call(RETIRED, String(model || '').toLowerCase());
// the tokens an answer took, as the service counted them: null when it did not say
// How far an answer may go on the web: searches and pages read in one request, the words one page may take, and how often a
// long one may be taken up again. Each search costs the member's key (@WebSearchPrice).
const WEB = { searches: 5, reads: 5, pageTokens: 20000, turns: 4 };
// A ranking (rank.js): what the model that goes first, each model that ranks, and the one that sums up are told beyond the rules of every answer
const sized = () => ({ 'most things': ranking.MOST.things, 'name length': ranking.MOST.name, 'facts length': ranking.MOST.facts });
const RANK_RULE = {
  // (where the writer chose the things before publishing, the note references them already: they are the set, and the model that goes first only says what the note tells of each)
  list: r => r.given ? skill.both('GatherTheFactsToRankBy', { ...sized(), asked: r.asked, others: r.asked > 1, count: r.given.length }).system : skill('ListTheThingsToRank', { ...sized(), asked: r.asked, others: r.asked > 1 }),
  rank: () => skill.both('RankTheSameThings', {}).system, sum: () => skill.both('SumUpEveryRanking', {}).system };
// `more`: the part of the input its maker read from its cache (cached) or wrote to it (wrote), both counted within
// input, and what the service itself says the answer cost in US dollars (cost), where it says so
const used = (input, output, more = {}) => {
  const i = Math.round(N(input)), o = Math.round(N(output));
  if (!(i >= 0 && o >= 0 && Number.isFinite(i + o) && (i || o))) return null;
  const out = { input: i, output: o }, c = Math.round(N(more.cached || 0)), w = Math.round(N(more.wrote || 0));
  if (c > 0) out.cached = Math.min(c, i);
  if (w > 0 && i - (out.cached || 0) > 0) out.wrote = Math.min(w, i - (out.cached || 0));
  if (more.cost !== undefined && more.cost !== null && Number.isFinite(N(more.cost)) && N(more.cost) >= 0) out.cost = N(more.cost);
  return out;
};
// what two rounds of one answer took, added up
const plusUsed = (a, b) => {
  if (!a || !b) return a || b || null;
  const out = { input: a.input + b.input, output: a.output + b.output };
  for (const k of ['searches', 'cached', 'wrote', 'runs']) if (a[k] || b[k]) out[k] = (a[k] || 0) + (b[k] || 0);
  if (a.cost !== undefined || b.cost !== undefined) out.cost = (a.cost || 0) + (b.cost || 0);
  return out;
};
// What kind of trouble a service's refusal is (Grok said his key was not accepted when the xAI credits behind it had run out, and
// the key was fine). Read from the status and from the words of the service's own error (theirwords.js), which are never
// repeated, since they may quote the key:
//   'credit'  no credit left, or a spending limit reached: xAI answers 403, OpenAI 429 (credit_balance_exhausted,
//             insufficient_quota, a spend limit), Anthropic 400 (its credit balance too low), Google 429 or 403 (billing), Meta 402
//   'busy'    more requests than the key may make for now (429, or a limit per minute)
//   'key'     the key itself was refused (401, or a 403 that says nothing of credit)
//   ''        anything else
const errText = data => {
  const out = [], walk = (v, d) => {
    if (d > 4 || v === null || v === undefined) return;
    if (typeof v === 'string') { out.push(v.slice(0, 800)); return; }
    if (Array.isArray(v)) { for (const x of v.slice(0, 6)) walk(x, d + 1); return; }
    if (typeof v === 'object') for (const k of ['code', 'type', 'status', 'reason', 'message', 'error', 'details', 'detail']) if (k in v) walk(v[k], d + 1);
  };
  walk(data, 0); return out.join(' \n ');
};
const troubleOf = (status, data) => {
  const t = errText(data);
  if (status === 402) return 'credit';
  if (status === 429 && means('busy', t)) return 'busy';
  if ([400, 401, 403, 429].includes(status) && means('credit', t)) return 'credit';
  if (status === 429) return 'busy';
  if (status === 401 || status === 403) return 'key';
  return '';
};
// what went wrong, in words a member can act on
const why = (status, who, data) => {
  const t = troubleOf(status, data);
  return t === 'credit' ? Sx('SaySaysTheAccountBehindThisKeyIsOutOfCreditOrHa06py', "{} says the account behind this key is out of credit or has reached its spending limit. The key itself is fine: add credit or raise the limit where the key was made, and it answers again", who)
    : t === 'busy' ? Sx('SayIsTakingNoMoreRequestsFromThisKeyForNowTryAg60bt', "{} is taking no more requests from this key for now. Try again in a minute", who)
    : t === 'key' ? Sx('SayDidNotAcceptThatKeyCheckThatItIsCopiedWholeA3lhf', "{} did not accept that key. Check that it is copied whole and still active", who)
    : status === 404 ? Sx('SayDoesNotOfferThatModelToThisKey11jh', "{} does not offer that model to this key", who)
    : status === 413 ? Sx('SayFoundTheNoteAndItsFilesTooLargeToReadAtOnce0o2p', "{} found the note and its files too large to read at once", who)
    : status === 0 ? Sx('SayCouldNotBeReachedOrTookTooLongToAnswerTryAga2nmn', "{} could not be reached, or took too long to answer. Try again in a moment", who)
    : Sx('SayAnsweredWithAnErrorTryAgainInAMoment7pi6', "{} answered with an error ({}). Try again in a moment", who, status);
};
// a refusal as the services below return it: its words, and what kind of trouble it is, so it can be checked again
// (`stopped`, where a reply came with no words in it: the reason the service gives for stopping, a code such as max_tokens.
// `how` is for the server's own log, which says the kind of trouble and never the service's words)
const fault = (status, who, data, stopped) => { const t = troubleOf(status, data); return { error: why(status, who, data), ...(t ? { trouble: t } : {}),
  how: stopped !== undefined ? 'a reply with no words' + (String(stopped || '').replace(/[^A-Za-z_]/g, '') ? ', stopped by ' + String(stopped).replace(/[^A-Za-z_]/g, '').slice(0, 24).toLowerCase() : '') : t ? t : status === 0 ? 'no reply in time' : 'status ' + (Number(status) || 0) }; };

// What is shown to an AI, in one neutral form that each service below writes in its own way:
//   { text }                     words
//   { image, type, b64 }         a photo, its bytes
//   { image, url }               a photo the service fetches itself, by its public address
//   { video, type, b64 }         a video, its bytes (only a service that watches video is given one)
//   { video, type, uri }         a video already uploaded to the service
const b64url = p => 'data:' + p.type + ';base64,' + p.b64;
// Pictures an AI makes for its answer. A service that draws offers its own picture models in its list of models; the
// best of those the key can use is found once in ten minutes (by a fingerprint of the key, never the key itself) and
// asked with the words the answer gave for the picture. What comes back is bytes: the server keeps them as a file of
// its own, written on the ledger by the version that answered. { bytes } or { error }.
const drawMemo = new Map(), ring = key => require('crypto').createHash('sha256').update(String(key)).digest('hex').slice(0, 24);
// The model is the first on the app's list on the ledger (@GrokImageModels, @GeminiAIVideoModels...) that the key can
// use; when the key offers none of those, the best its own list has; when even that finds none, the first on the
// ledger's list, for the service to accept or refuse. A key's list that did not arrive says nothing about the key:
// the ledger's first model is tried then too, and the service says itself what is wrong if something is. That choice
// is not remembered, so the list is asked for again the next time.
async function drawModel(who, key, list, order, ledger = []) {
  const k = who + ':' + ring(key) + ':' + ledger.join(','), had = drawMemo.get(k);
  if (had && Date.now() - had.at < 600000) return had.model;
  const ids = await list(), model = ids ? (ledger.find(m => has(ids, m)) || order.map(re => ids.find(id => re.test(id))).find(Boolean) || ledger[0] || '') : ledger[0] || '';
  if (drawMemo.size > 2000) drawMemo.clear();
  if (ids) drawMemo.set(k, { at: Date.now(), model });
  return model;
}
const dataUrl = f => 'data:' + f.type + ';base64,' + f.bytes.toString('base64');
// a question that carries a file, for a maker that takes it as one: answered as `call` answers
async function sendFile(to, headers, fields, f) {
  try {
    const form = new FormData(); for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
    form.append('image', new Blob([f.bytes], { type: f.type }), 'picture.' + (/\/(png|webp|gif)/.exec(f.type) || ['', 'jpg'])[1]);
    const r = await fetch(to, { method: 'POST', headers, body: form, signal: AbortSignal.timeout(240000) });
    return { status: r.status, data: await r.json().catch(() => null) };
  } catch (e) { return { status: 0, data: null }; }
}
const bytesOf = async got => {                               // a picture handed back as base64, or (from an older model) by an address of the service's own
  if (got && got.b64) return Buffer.from(got.b64, 'base64');
  if (got && /^https:\/\//.test(got.url || '')) { try { const r = await fetch(got.url, { signal: AbortSignal.timeout(60000) }); if (r.ok && Number(r.headers.get('content-length') || 0) <= 25 * MB) { const b = Buffer.from(await r.arrayBuffer()); return b.length <= 25 * MB ? b : null; } } catch (e) { /* not fetched */ } }
  return null;
};

// A video, fetched from where the service left it (its addresses do not last): up to 300 MB.
async function fetchBig(url, headers = {}) {
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(300000) });
    if (!r.ok || Number(r.headers.get('content-length') || 0) > 300 * MB) return null;
    const b = Buffer.from(await r.arrayBuffer()); return b.length && b.length <= 300 * MB ? b : null;
  } catch (e) { return null; }
}
// How long a video runs, read from the file itself with ffprobe, where the server has it. Null when it cannot tell.
function secondsOf(bytes) {
  return new Promise(done => {
    let out = '', over = false;
    try {
      const p = require('child_process').spawn('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', '-i', 'pipe:0']);
      const stop = setTimeout(() => { over = true; try { p.kill(); } catch (e) { /* gone */ } }, 20000);
      p.stdout.on('data', d => { out += d; }); p.on('error', () => { clearTimeout(stop); done(null); }); p.stdin.on('error', () => {});
      p.on('close', () => { clearTimeout(stop); const s = Number(out.trim()); done(!over && Number.isFinite(s) && s > 0 ? s : null); });
      p.stdin.end(bytes);
    } catch (e) { done(null); }
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const clip = s => Math.min(SECONDS.most, Math.max(SECONDS.least, Math.round(N(s) || SECONDS.usual)));

// A model that speaks or listens rather than writes (a voice or live model, speech to text) answers no post: GPT-Live 1.1 is
// OpenAI's voice model, offered by the same list as its writing models, and asked to write it only refuses
const SPOKEN = /(^|[-_.])(live|voice|speech|realtime|audio|tts|transcribe|transcription)([-_.]|$)/i;
const geminiWrites = id => /^gemini/.test(id) && !/(embedding|tts|image|banana|live|audio|transcribe|robotics|computer-use|aqa)/.test(id);
// Google's picture models were first named after the Gemini they are made from ("gemini-3.1-flash-image" is Nano Banana 2) and
// carry their own number since ("gemini-nano-banana-3"). A picture model is told by either name, and the older ids are read as
// the line they belong to, so a new one is known as newer than the one listed and takes its place.
const geminiDraws = id => /(image|banana)/.test(id) && !/(embedding|tts|live|audio)/.test(id);
const BANANA = { 'gemini-2.5-flash-image': 'gemini-nano-banana-1', 'gemini-3.1-flash-image': 'gemini-nano-banana-2', 'gemini-3.1-flash-lite-image': 'gemini-nano-banana-2-lite', 'gemini-3-pro-image': 'gemini-nano-banana-pro' };
// What a picture costs where its maker's price list is known when the model is first met (US dollars, at 1K, as Mench asks):
// written under @ImagePrice with the model, so its pictures are costed from the first one. Any other new model has no price
// until one is set on the ledger.
const EACH = { 'gemini-nano-banana-3': '0.0336', 'gemini-nano-banana-2.1': '0.0336' };
const openaiLike = (who, env, url, keep, order, tokens, draws, films, { via: call = call0, exact = false, batches = false, edits = '' } = {}) => ({
  who, video: false, inline: 15 * MB, total: 24 * MB, url: true, formats: null, draws: !!draws, films: !!films,
  chat: id => keep(String(id)),          // whether a model of this service answers posts
  mute: id => SPOKEN.test(String(id)),   // one that plainly does not write (New Models takes it off a list of versions)
  // the model a key makes pictures or video with: the ledger's list first (see drawModel)
  async pickMedia(key, kind, ledger) {
    const order = kind === 'video' ? films : draws;
    if (!order) return '';
    const list = async () => { const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } }); return r.status === 200 && r.data && Array.isArray(r.data.data) ? r.data.data.sort((a, b) => N(b.created || 0) - N(a.created || 0)).map(m => String(m.id)) : null; };
    return drawModel(who + ':' + kind, key, list, order, ledger);
  },
  /* one picture: { bytes, model, used } (used: the tokens, from a model priced by the token) or { error }. `of`: one there is, to
     change: { kind, bytes, type, change }. Each maker takes it in its own way (`edits`: OpenAI a list of addresses, xAI one
     address, Meta the file; read in their guides). One that is not taken (a model that changes none, a kind of file it does not
     read) costs nothing, and a new one is made from the whole description, as before */
  async draw(key, prompt, model, of = null) {
    if (!draws) return { error: Sx('SayDoesNotMakePicturesHere033w', "{} does not make pictures here", who) };
    if (!model) return { error: Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no model that makes pictures", who) };
    const auth = { authorization: 'Bearer ' + key }, asIs = /^dall-e|^grok/.test(model) ? { response_format: 'b64_json' } : {}, ask = (to, body) => call(base(env, url) + to, { method: 'POST', ms: 240000, headers: auth, body });
    let r = null;
    if (of && of.kind === 'photo' && of.change && edits) {
      const say = { model, prompt: String(of.change).slice(0, 3000), n: 1, ...asIs };
      r = edits === 'file' ? await sendFile(base(env, url) + '/images/edits', auth, say, of) : await ask('/images/edits', edits === 'list' ? { ...say, images: [{ image_url: dataUrl(of) }] } : { ...say, image: { url: dataUrl(of) } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) r = null;
    }
    if (!r) r = await ask('/images/generations', { model, prompt: String(prompt).slice(0, 3000), n: 1, ...asIs });
    const one = r.status === 200 && r.data && Array.isArray(r.data.data) ? r.data.data[0] : null, bytes = await bytesOf(one && { b64: one.b64_json, url: one.url });
    const u = (r.data && r.data.usage) || {};
    return bytes ? { bytes, model, used: used(u.input_tokens, u.output_tokens) || undefined } : fault(r.status === 200 ? 500 : r.status, who, r && r.data);
  },
  /* one video (xAI): asked for, then waited on, up to ten minutes. { bytes, model, seconds } or { error }. `of`: a video there
     is, to change (up to 8.7 seconds long) or to go on from (2 to 15 seconds, by 2 to 10 more), which one of its models does;
     or a picture there is, to set moving. What is not taken is made from the whole description instead */
  async film(key, prompt, model, seconds, of = null) {
    if (!films) return { error: Sx('SayDoesNotMakeVideoHere8tgv', "{} does not make video here", who) };
    if (!model) return { error: Sx('SayYourKeyOffersNoModelThatMakesVideo9wf9', "Your {} key offers no model that makes video", who) };
    const auth = { authorization: 'Bearer ' + key }, want = clip(seconds);
    const ask = async (to, body) => { const r = await call(base(env, url) + to, { method: 'POST', ms: 60000, headers: auth, body }), id = r.status === 200 && r.data ? String(r.data.request_id || r.data.id || '') : ''; return { r, id: /^[\w-]{1,200}$/.test(id) ? id : '' }; };
    const plain = { duration: want, aspect_ratio: '16:9', resolution: '720p' }, long = of && of.kind === 'video' ? await secondsOf(of.bytes) : null, fits = (least, most) => long === null || (long >= least && long <= most);
    let id = '', r = null;
    if (of && of.kind === 'video' && /mp4/.test(of.type)) {
      const by = 'grok-imagine-video', video = { url: dataUrl(of) };
      if (of.extend && fits(2, 15)) ({ id, r } = await ask('/videos/extensions', { model: by, prompt: String(of.extend).slice(0, 3000), duration: Math.min(10, want), video }));
      else if (of.change && fits(0, 8.7)) ({ id, r } = await ask('/videos/edits', { model: by, prompt: String(of.change).slice(0, 3000), video }));
      if (id) model = by;
    } else if (of && of.kind === 'photo') ({ id, r } = await ask('/videos/generations', { model, prompt: String(of.change || of.extend).slice(0, 3000), image: { url: dataUrl(of) }, ...plain }));
    if (!id) ({ id, r } = await ask('/videos/generations', { model, prompt: String(prompt).slice(0, 3000), ...plain }));
    if (!id) return fault(r.status === 200 ? 500 : r.status, who, r && r.data);
    for (let i = 0; i < 120; i++) {
      await wait(i < 3 ? 2000 : 5000);
      const g = await call(base(env, url) + '/videos/' + encodeURIComponent(id), { headers: auth, ms: 30000 });
      const st = g.status === 200 && g.data ? String(g.data.status || '') : g.status === 202 ? 'pending' : 'failed';
      if (st === 'done' || (g.data && g.data.video && g.data.video.url)) {
        const v = (g.data && g.data.video) || {}, at = String(v.url || ''), bytes = /^https:\/\//.test(at) || at.startsWith(base(env, url) + '/') ? await fetchBig(at) : null;      // its own address, or (in a test) the stand-in's
        if (!bytes) return { error: Sx('SayTheVideoWasMadeButCouldNotBeFetchedFrom0weg', "The video was made but could not be fetched from {}", who) };
        return { bytes, model, seconds: N(v.duration) > 0 ? N(v.duration) : (await secondsOf(bytes)) || want };
      }
      if (st === 'failed' || st === 'expired' || g.status === 401 || g.status === 403 || g.status === 404) return { error: Sx('SayCouldNotMakeTheVideo7kib', "{} could not make the video", who) };
    }
    return { error: Sx('SayTookTooLongToMakeTheVideo502k', "{} took too long to make the video", who) };
  },
  async models(key) {
    const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } });
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return fault(r.status || 500, who, r && r.data);
    const ids = r.data.data.sort((a, b) => N(b.created || 0) - N(a.created || 0)).map(m => String(m.id)).filter(keep);
    return { models: ids, first: pick(ids, order) };
  },
  // every model the key can use, for New Models (ai.js, discover): each with when it came out (seconds) and what the service calls it
  async catalog(key) {
    const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } });
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return fault(r.status || 500, who, r && r.data);
    const all = r.data.data.filter(m => m && m.id).map(m => ({ id: String(m.id), created: N(m.created) || 0, name: '' })), any = (pats, id) => !!pats && pats.some(x => x.test(id));
    return { chat: all.filter(m => keep(m.id)), image: all.filter(m => any(draws, m.id)), video: all.filter(m => any(films, m.id)) };
  },
  // A question that can wait (@Batch): OpenAI's Batch API takes a file of requests, one a line, and hands back a file of
  // answers within a day, at its batch price. One question is one line. { id } or { error }; then { pending }, { text, used } or { error }
  ...(batches ? { batch: {
    async submit(key, model, system, parts) {
      const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: p.b64 ? b64url(p) : p.url } });
      const line = JSON.stringify({ custom_id: 'mench', method: 'POST', url: '/v1/chat/completions', body: { model, messages: [{ role: 'system', content: system }, { role: 'user', content }], [tokens]: ROOM, response_format: { type: 'json_object' } } });
      let up = null, file = null;
      try {
        const form = new FormData(); form.append('purpose', 'batch'); form.append('file', new Blob([line + '\n'], { type: 'application/jsonl' }), 'mench.jsonl');
        up = await fetch(base(env, url) + '/files', { method: 'POST', headers: { authorization: 'Bearer ' + key }, body: form, signal: AbortSignal.timeout(60000) });
        file = await up.json().catch(() => null);
      } catch (e) { return fault(0, who, null); }
      if (!up.ok || !file || !/^[\w-]{3,200}$/.test(String(file.id || ''))) return fault(up.ok ? 500 : up.status, who, file);
      const r = await call(base(env, url) + '/batches', { method: 'POST', ms: 60000, headers: { authorization: 'Bearer ' + key }, body: { input_file_id: file.id, endpoint: '/v1/chat/completions', completion_window: '24h' } });
      const id = r.status === 200 && r.data ? String(r.data.id || '') : '';
      return /^[\w-]{3,200}$/.test(id) ? { id } : fault(r.status === 200 ? 500 : r.status, who, r && r.data);
    },
    async poll(key, id) {
      const auth = { authorization: 'Bearer ' + key }, r = await call(base(env, url) + '/batches/' + encodeURIComponent(id), { headers: auth });
      if (r.status === 404) return { error: 'gone' };
      if (r.status !== 200 || !r.data) return { pending: true };                       // a look that failed says nothing of the batch
      const st = String(r.data.status || '');
      if (['failed', 'expired', 'cancelled', 'cancelling'].includes(st)) return { error: st };
      if (st !== 'completed') return { pending: true };
      const fid = String(r.data.output_file_id || r.data.error_file_id || '');
      if (!/^[\w-]{3,200}$/.test(fid)) return { error: 'empty' };
      const out = await call(base(env, url) + '/files/' + encodeURIComponent(fid) + '/content', { headers: auth, ms: 60000 });      // one request, so one line: it reads as JSON
      if (out.status !== 200 || !out.data) return { pending: true };
      const body = out.data.response && N(out.data.response.status_code) === 200 ? out.data.response.body : null;
      const text = body && body.choices && body.choices[0] && body.choices[0].message ? String(body.choices[0].message.content || '') : '';
      if (!text.trim()) return { error: 'empty' };
      const u = body.usage || {}, d = u.prompt_tokens_details || u.input_tokens_details || {};
      return { text, used: used(u.prompt_tokens ?? u.input_tokens, u.completion_tokens ?? u.output_tokens, { cached: d.cached_tokens, wrote: d.cache_write_tokens ?? d.cache_creation_tokens }) };
    } } } : {}),
  async ask(key, model, system, parts, opts = {}) {      // opts: what its member chose (harness.asking): most, the room for the answer in tokens; effort; ms, how long it is waited for. words: plain words come back, and no JSON
    const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: p.b64 ? b64url(p) : p.url } });
    const body = { model, messages: [{ role: 'system', content: system }, { role: 'user', content }], [tokens]: opts.most || ROOM, ...(opts.words ? {} : { response_format: { type: 'json_object' } }), ...(opts.effort ? { reasoning_effort: opts.effort } : {}) };      // room for a model that thinks before it writes: its thinking is counted against the same number
    const send = () => call !== call0 ? call(base(env, url) + '/chat/completions', { method: 'POST', ms: opts.ms || WAIT, headers: { authorization: 'Bearer ' + key }, body }) : askLong(base(env, url) + '/chat/completions', {      // (an address somebody typed is asked through its own guard, outbound.js)
      headers: { authorization: 'Bearer ' + key }, ms: opts.ms, shape: 'openai', hears: opts.hears, plain: body, body: { ...body, stream: true, stream_options: { include_usage: true } } });
    let r = await send();
    if (roomy(r) && body[tokens] > SMALL) { body[tokens] = SMALL; r = await send(); }      // a model that cannot write that much: asked with less room
    if (r.status === 400 && body.reasoning_effort) { delete body.reasoning_effort; r = await send(); }      // a model that takes no such choice: asked again without it, and it thinks as it always does
    if (r.status === 400 && body.response_format) { delete body.response_format; r = await send(); }      // a model without a JSON mode: asked again, in words alone
    const text = r.status === 200 && r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message ? String(r.data.choices[0].message.content || '') : '';
    const u = (r.data && r.data.usage) || {};               // prompt_tokens and completion_tokens (the reasoning is counted in the second)
    // what was read from the maker's cache is part of prompt_tokens, and so is what was written to it, where a maker charges for that
    const d = u.prompt_tokens_details || u.input_tokens_details || {};
    const took = used(u.prompt_tokens ?? u.input_tokens, u.completion_tokens ?? u.output_tokens, { cached: d.cached_tokens, wrote: d.cache_write_tokens ?? d.cache_creation_tokens, ...(exact ? { cost: u.cost } : {}) });
    return text.trim() && !r.cut ? { text, used: took } : { ...fault(r.status === 200 ? 500 : r.status, who, r && r.data, r.status === 200 ? (((r.data || {}).choices || [])[0] || {}).finish_reason || '' : undefined), ...(took ? { used: took } : {}) };
  }
});

// Each AI app the code can speak to, by its id on the ledger. An app listed under @AIApps that is not here can be
// followed but not connected yet. `inline`: the largest photo sent as bytes; `total`: all the bytes of one question;
// `url`: whether it fetches a photo by its address; `formats`: the photo types it reads, when it does not read them all.
const SERVICES = {
  3467909: {                                                 // @Claude
    who: 'Anthropic', where: 'console.anthropic.com, under API keys', starts: 'sk-ant-', video: false, inline: 3.7 * MB, total: 22 * MB, url: true, formats: null,
    chat: id => /^claude/.test(String(id)), mute: () => false,
    async models(key) {
      const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return fault(r.status || 500, 'Anthropic', r && r.data);
      const ids = r.data.data.map(m => String(m.id));
      return { models: ids, first: pick(ids, [/sonnet/, /opus/, /haiku/]) };
    },
    async catalog(key) {
      const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return fault(r.status || 500, 'Anthropic', r && r.data);
      return { chat: r.data.data.filter(m => m && m.id).map(m => ({ id: String(m.id), created: Math.floor((Date.parse(m.created_at || '') || 0) / 1000), name: String(m.display_name || '') })), image: [], video: [] };
    },
    // A question that can wait (@Batch): Anthropic's Message Batches take the same request as a message does and answer
    // within a day, at the batch price. One question is one request, so its results are one line. { id } or { error };
    // then { pending }, { text, used } or { error }
    batch: {
      async submit(key, model, system, parts) {
        const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image', source: p.b64 ? { type: 'base64', media_type: p.type, data: p.b64 } : { type: 'url', url: p.url } });
        const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/messages/batches', { method: 'POST', ms: 60000, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
          body: { requests: [{ custom_id: 'mench', params: { model, max_tokens: ROOM, system, messages: [{ role: 'user', content }] } }] } });
        const id = r.status === 200 && r.data ? String(r.data.id || '') : '';
        return /^[\w-]{3,200}$/.test(id) ? { id } : fault(r.status === 200 ? 500 : r.status, 'Anthropic', r && r.data);
      },
      async poll(key, id) {
        const root = base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1'), auth = { 'x-api-key': key, 'anthropic-version': '2023-06-01' };
        const r = await call(root + '/messages/batches/' + encodeURIComponent(id), { headers: auth });
        if (r.status === 404) return { error: 'gone' };
        if (r.status !== 200 || !r.data) return { pending: true };                     // a look that failed says nothing of the batch
        if (r.data.processing_status !== 'ended') return { pending: true };
        const out = await call(root + '/messages/batches/' + encodeURIComponent(id) + '/results', { headers: auth, ms: 60000 });      // one request, so one line: it reads as JSON
        if (out.status !== 200 || !out.data) return { pending: true };
        const res = out.data.result || {}, msg = res.type === 'succeeded' ? res.message : null;
        if (!msg) return { error: String(res.type || 'empty') };
        const text = (Array.isArray(msg.content) ? msg.content : []).filter(c => c.type === 'text').map(c => c.text).join(''), u = msg.usage || {};
        if (!text.trim()) return { error: 'empty' };
        return { text, used: used(N(u.input_tokens || 0) + N(u.cache_creation_input_tokens || 0) + N(u.cache_read_input_tokens || 0), u.output_tokens, { cached: u.cache_read_input_tokens, wrote: u.cache_creation_input_tokens }) };
      }
    },
    web: true,                                               // it can search the web and read pages itself (Anthropic's own tools)
    code: true,                                              // and run code in Anthropic's own sandbox (its code execution tool)
    async ask(key, model, system, parts, opts = {}) {
      const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image', source: p.b64 ? { type: 'base64', media_type: p.type, data: p.b64 } : { type: 'url', url: p.url } });
      // its own tools, run by Anthropic and not here: the web, and code in Anthropic's sandbox. The tool's name and version are
      // as Anthropic's page gave them in December 2026; no beta header is asked for.
      const tools = [...(opts.web ? [{ type: 'web_search_20250305', name: 'web_search', max_uses: WEB.searches }, { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: WEB.reads, max_content_tokens: WEB.pageTokens }] : []),
        ...(opts.code ? [{ type: 'code_execution_20250825', name: 'code_execution' }] : [])];
      // Where the same question is sent again within minutes (an answer that acts through a connection, round after
      // round), the rules and the question are marked for Anthropic's cache: written once at a little more than the
      // input price, then read at a fraction of it. A question asked once is not marked, so it pays nothing more.
      if (opts.cache) parts.forEach((p, i) => { if (p.cache && content[i]) content[i].cache_control = { type: 'ephemeral' }; });
      const sys = opts.cache ? [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }] : system;
      const messages = [{ role: 'user', content }], sum = { input: 0, output: 0, searches: 0, cached: 0, wrote: 0, runs: 0 };
      let r = null, blocks = [], container = '', effort = opts.effort || '', room = opts.most || ROOM;
      for (let turn = 0; turn < (tools.length ? WEB.turns : 1); turn++) {
        // what its member chose (harness.asking): the room for the answer, how long it is waited for, and how hard it is asked to
        // think (output_config.effort). A model that takes no such choice refuses the request: it is asked again without it
        const plain = () => ({ model, max_tokens: room, system: sys, messages, ...(tools.length ? { tools } : {}), ...(container ? { container } : {}), ...(effort ? { output_config: { effort } } : {}) });
        const send = () => askLong(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/messages', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, ms: opts.ms, shape: 'claude', hears: opts.hears, plain: plain(), body: { ...plain(), stream: true } });
        r = await send();
        if (roomy(r) && room > SMALL) { room = SMALL; r = await send(); }
        if (r.status === 400 && effort) { effort = ''; r = await send(); }
        const u = (r.data && r.data.usage) || {};           // input_tokens leaves out what was written to or read from the cache: all three are input
        sum.input += N(u.input_tokens || 0) + N(u.cache_creation_input_tokens || 0) + N(u.cache_read_input_tokens || 0); sum.output += N(u.output_tokens || 0);
        sum.cached += N(u.cache_read_input_tokens || 0); sum.wrote += N(u.cache_creation_input_tokens || 0);
        sum.searches += N((u.server_tool_use || {}).web_search_requests || 0); sum.runs += N((u.server_tool_use || {}).code_execution_requests || 0);
        blocks = r.status === 200 && r.data && Array.isArray(r.data.content) ? r.data.content : [];
        if (r.data && r.data.container && r.data.container.id) container = String(r.data.container.id);      // the sandbox its code ran in: named again when a paused turn goes on, so its files are still there
        if (!(r.status === 200 && r.data && r.data.stop_reason === 'pause_turn')) break;
        messages.splice(1, 1, { role: 'assistant', content: blocks });      // a long search or run paused: sent back as it stands, and it goes on
      }
      let after = -1; blocks.forEach((c, i) => { if (/_tool_result$/.test(String(c.type))) after = i; });      // what it said before its last search or read is not the answer
      const text = blocks.filter((c, i) => c.type === 'text' && i > after).map(c => c.text).join('') || blocks.filter(c => c.type === 'text').map(c => c.text).join('');
      const got = used(sum.input, sum.output, { cached: sum.cached, wrote: sum.wrote });
      if (got && sum.searches) got.searches = sum.searches;
      if (got && sum.runs) got.runs = sum.runs;
      return text.trim() ? { text, used: got } : { ...fault(r && r.status === 200 ? 500 : r ? r.status : 0, 'Anthropic', r && r.data, r && r.status === 200 ? (r.data && r.data.stop_reason) || '' : undefined), ...(got ? { used: got } : {}) };
    }
  },
  42858: { ...openaiLike('OpenAI', 'AI_BASE_CHATGPT', 'https://api.openai.com/v1', id => /^(gpt-|o\d|chatgpt-)/.test(id) && !/(audio|realtime|image|tts|transcribe|embedding|moderation|search|instruct|codex)/.test(id) && !SPOKEN.test(id), [/^gpt-5(?!.*(mini|nano))/, /^gpt-4o$/, /^gpt-/], 'max_completion_tokens', [/^gpt-image.*flare/, /^gpt-image-(?!.*mini)/, /^gpt-image/, /^dall-e-3/], null, { batches: true, edits: 'list' }),
    where: 'platform.openai.com, under API keys', starts: 'sk-' },      // @ChatGPT
  3423948: { ...openaiLike('xAI', 'AI_BASE_GROK', 'https://api.x.ai/v1', id => /^grok/.test(id) && !/(image|imagine|vision)/.test(id) && !SPOKEN.test(id), [/^grok-(?!.*(mini|fast))/, /^grok/], 'max_tokens', [/^grok-imagine-image(?!.*video)/, /^grok-.*image/], [/^grok-imagine-video(?!.*lite)/, /^grok-imagine-video/, /^grok-.*video/], { edits: 'one' }),
    where: 'console.x.ai, under API keys', starts: 'xai-', formats: ['image/jpeg', 'image/png'] },      // @Grok: JPEG and PNG only
  // @Muse: Meta's Muse models, through the Meta Model API, which speaks OpenAI's Chat Completions. Pictures by Muse Image.
  muse: { ...openaiLike('Meta', 'AI_BASE_MUSE', 'https://api.meta.ai/v1', id => /^muse-(spark|wonder|ember)/.test(id) && !/(contributor|image|voice|transcribe)/.test(id) && !SPOKEN.test(id), [/^muse-wonder/, /^muse-spark/, /^muse/], 'max_completion_tokens', [/^muse-image/], null, { edits: 'file' }),
    where: 'dev.meta.ai, under API keys', starts: '' },
  // @OpenRouter: the models of every maker through one key, by OpenRouter, which speaks OpenAI's Chat Completions. Its
  // list of models is the same for every key and names each model's prices, so a key is tried where OpenRouter says
  // whose it is (GET /key), and what an answer cost is what OpenRouter says it charged for it (usage.cost). `open`: the
  // ledger does not mirror its list. A member chooses the model their connection answers with, and a model becomes a
  // version on the ledger, with its prices, the first time it answers.
  openrouter: (() => {
    const root = () => base('AI_BASE_OPENROUTER', 'https://openrouter.ai/api/v1'), auth = key => ({ authorization: 'Bearer ' + key });
    const svc = openaiLike('OpenRouter', 'AI_BASE_OPENROUTER', 'https://openrouter.ai/api/v1', () => true, [/^openrouter\/auto$/], 'max_tokens', null, null, { exact: true });
    const writes = m => { const out = (m.architecture && m.architecture.output_modalities) || ['text']; return Array.isArray(out) && out.includes('text') && !out.includes('image') && !out.includes('audio') && !SPOKEN.test(String(m.id)) && /^[\w.:/-]{1,120}$/.test(String(m.id)); };
    let listed = { at: 0, rows: [] };
    const list = async key => {
      if (Date.now() - listed.at < 3600000 && listed.rows.length) return listed.rows;
      const r = await call(root() + '/models', { headers: auth(key), ms: 30000 });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return fault(r.status || 500, 'OpenRouter', r && r.data);
      listed = { at: Date.now(), rows: r.data.data.filter(m => m && m.id && writes(m)).sort((a, b) => N(b.created || 0) - N(a.created || 0)) };
      return listed.rows;
    };
    // a price for one token, as a price for a million of them: null where OpenRouter names none (a model whose price depends on where it is sent)
    const perMillion = x => { const v = N(x); return x !== undefined && x !== null && x !== '' && Number.isFinite(v) && v >= 0 ? Math.round(v * 1e12) / 1e6 : null; };
    return { ...svc, catalog: undefined, open: true, where: 'openrouter.ai, under Keys', starts: 'sk-or-',
      async models(key) {
        const who = await call(root() + '/key', { headers: auth(key) });
        if (who.status !== 200) return fault(who.status || 500, 'OpenRouter', who && who.data);
        const rows = await list(key); if (rows.error) return rows;
        const ids = rows.map(m => String(m.id));
        return { models: ids, first: pick(ids, [/^openrouter\/auto$/]) };
      },
      // what OpenRouter lists for one model: its name, and its prices in US dollars a million tokens
      async listing(key, model) {
        const rows = await list(key), m = rows.error ? null : rows.find(x => String(x.id) === model), p = (m && m.pricing) || {};
        return m ? { name: String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 80), input: perMillion(p.prompt), output: perMillion(p.completion), cached: perMillion(p.input_cache_read), wrote: perMillion(p.input_cache_write) } : null;
      } };
  })(),
  3455007: {                                                 // @GeminiAI: the one that watches video
    who: 'Google', where: 'aistudio.google.com, under Get API key', starts: 'AIza', video: true, inline: 15 * MB, total: 15 * MB, url: false, formats: null,
    chat: id => geminiWrites(String(id)), mute: id => /(embedding|tts|image|banana|live|audio|transcribe|robotics|computer-use|aqa)/.test(String(id)),
    async models(key) {
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.models)) return fault(r.status === 400 ? 401 : r.status || 500, 'Google', r && r.data);
      const ids = r.data.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, '')).filter(geminiWrites);
      return { models: ids, first: pick(ids, [/pro(?!.*(preview|exp))/, /flash(?!.*(lite|preview|exp))/, /^gemini/]) };
    },
    async catalog(key) {      // Google says nothing of when a model came out: New Models goes by the number in its name
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.models)) return fault(r.status === 400 ? 401 : r.status || 500, 'Google', r && r.data);
      const all = r.data.models.filter(m => m && m.name && (m.supportedGenerationMethods || []).includes('generateContent')).map(m => ({ id: String(m.name).replace(/^models\//, ''), created: 0, name: String(m.displayName || '') })).filter(m => /^gemini/.test(m.id));
      return { chat: all.filter(m => geminiWrites(m.id)), image: all.filter(m => geminiDraws(m.id)), video: [] };
    },
    draws: true, films: true,
    async pickMedia(key, kind, ledger) {
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta');
      const list = async () => { const r = await call(root + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } }); return r.status === 200 && r.data && Array.isArray(r.data.models) ? r.data.models.map(m => String(m.name).replace(/^models\//, '')) : null; };
      return drawModel('Google:' + kind, key, list, kind === 'video' ? [/omni(?!.*lite)/, /omni/, /veo/] : [/nano-banana-\d(?!.*lite)/, /flash-image(?!.*lite)/, /-image(?!.*lite)/, /image|banana/], ledger);
    },
    async draw(key, prompt, model, of = null) {              // of: a picture there is, to change: it goes with the words
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta');
      if (!model) return { error: Sx('SayYourGoogleKeyOffersNoModelThatMakesPictures0o0e', "Your Google key offers no model that makes pictures") };
      let r = null, bytes = null;
      for (const parts of [...(of && of.kind === 'photo' && of.change ? [[{ inlineData: { mimeType: of.type, data: of.bytes.toString('base64') } }, { text: String(of.change).slice(0, 3000) }]] : []), [{ text: String(prompt).slice(0, 3000) }]]) {
        r = await call(root + '/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', ms: 240000, headers: { 'x-goog-api-key': key }, body: { contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['IMAGE'] } } });
        const got = r.status === 200 && r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content ? r.data.candidates[0].content.parts || [] : [];
        const pic = got.find(p => !p.thought && (p.inlineData || p.inline_data)), d = pic && (pic.inlineData || pic.inline_data); bytes = d && d.data ? Buffer.from(d.data, 'base64') : null;
        if (bytes) break;
      }
      return bytes ? { bytes, model } : fault(r.status === 200 ? 500 : r.status === 400 ? 401 : r.status, 'Google', r && r.data);
    },
    // one video, from Gemini Omni through the Interactions API: answered in one call, the video in the model's output,
    // as its bytes or as a file in Google's store that is fetched once it is ready. { bytes, model, seconds } or { error }
    async film(key, prompt, model, seconds, of = null) {     // of: a video there is, to change or to go on from, or a picture to set moving: it goes with the words
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta'), auth = { 'x-goog-api-key': key }, want = clip(seconds);
      if (!model) return { error: Sx('SayYourGoogleKeyOffersNoModelThatMakesVideo2kcg', "Your Google key offers no model that makes video") };
      let r = null, out = null;
      const long = '\n\nLength: about ' + want + ' seconds.', film = of && of.kind === 'video';
      for (const ask of [...(of ? [{ input: [{ type: 'user_input', content: [{ type: film ? 'video' : 'image', mime_type: of.type, data: of.bytes.toString('base64') }, { type: 'text', text: String(film && of.extend ? of.extend : of.change || of.extend).slice(0, 3000) + (film && !of.extend ? '' : long) }] }], ...(film ? { generation_config: { video_config: { task: of.extend ? 'extend' : 'edit' } } } : {}) }] : []), { input: String(prompt).slice(0, 3000) + long }]) {
        r = await call(root + '/interactions', { method: 'POST', ms: 600000, headers: auth, body: { model, ...ask, response_format: { type: 'video', aspect_ratio: '16:9', resolution: '720p' } } });
        const steps = r.status === 200 && r.data ? (Array.isArray(r.data.steps) ? r.data.steps : Array.isArray(r.data.outputs) ? [{ type: 'model_output', content: r.data.outputs }] : []) : [];
        out = steps.filter(x => x && x.type === 'model_output').flatMap(x => Array.isArray(x.content) ? x.content : [x.content]).find(c => c && c.type === 'video');
        if (out) break;
      }
      if (!out) return fault(r.status === 200 ? 500 : r.status === 400 ? 401 : r.status, 'Google', r && r.data);
      let bytes = out.data ? Buffer.from(out.data, 'base64') : null;
      const file = !bytes && /\/files\/([\w-]{1,200})/.exec(String(out.uri || ''));
      if (file) {
        for (let i = 0; i < 60; i++) {
          const g = await call(root + '/files/' + file[1], { headers: auth });
          if (g.status !== 200 || !g.data || g.data.state === 'FAILED') break;
          if (!g.data.state || g.data.state === 'ACTIVE') { bytes = await fetchBig(root + '/files/' + file[1] + ':download?alt=media', auth); break; }
          await wait(3000);
        }
      }
      if (!bytes) return { error: Sx('SayTheVideoWasMadeButCouldNotBeFetchedFromGoogl77nq', "The video was made but could not be fetched from Google") };
      const said = N(out.duration_seconds || out.duration || (out.video_metadata && out.video_metadata.duration_seconds));
      return { bytes, model, seconds: said > 0 ? said : (await secondsOf(bytes)) || want };
    },
    // a video too large to send in the question is uploaded to Google's own file store first, then named in the question
    async upload(key, bytes, type, name) {
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta'), up = /\/v1beta$/.test(root) ? root.replace(/\/v1beta$/, '/upload/v1beta') : root + '/upload/v1beta';
      try {
        const start = await fetch(up + '/files', { method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(bytes.length), 'X-Goog-Upload-Header-Content-Type': type, 'content-type': 'application/json' }, body: JSON.stringify({ file: { display_name: name } }) });
        const to = start.headers.get('x-goog-upload-url');
        if (!start.ok || !to) return null;
        const sent = await fetch(to, { method: 'POST', signal: AbortSignal.timeout(300000), headers: { 'Content-Length': String(bytes.length), 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: bytes });
        let file = sent.ok ? (await sent.json()).file : null;
        for (let i = 0; file && file.state && file.state !== 'ACTIVE' && i < 60; i++) {      // a video is read by Google before it can be asked about: up to two minutes
          if (file.state === 'FAILED') return null;
          await new Promise(r => setTimeout(r, 2000));
          const r = await call(root + '/' + file.name, { headers: { 'x-goog-api-key': key } }); file = r.status === 200 ? r.data : null;
        }
        return file && file.uri && (!file.state || file.state === 'ACTIVE') ? file.uri : null;
      } catch (e) { return null; }
    },
    code: true,                                              // it can run code in Google's own sandbox (the Gemini API's code execution tool)
    async ask(key, model, system, parts, opts = {}) {
      const content = parts.map(p => p.text !== undefined ? { text: p.text } : p.uri ? { fileData: { mimeType: p.type, fileUri: p.uri } } : { inlineData: { mimeType: p.type, data: p.b64 } });
      // With code execution Google runs the code the model writes and hands it the result, inside the one request: the parts then
      // hold the code and what it printed between the words. A JSON-only reply is not asked for beside a tool, so the protocol's
      // JSON is read out of the words, as for every service that has no such setting. what its member chose (harness.asking): the
      // room for the answer, how long it is waited for, and how hard it is asked to think (thinkingConfig.thinkingLevel). A model
      // that takes no such choice refuses the request: it is asked again without it
      const send = (effort, room) => askLong(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models/' + encodeURIComponent(model) + ':streamGenerateContent?alt=sse', { headers: { 'x-goog-api-key': key }, ms: opts.ms, shape: 'gemini', hears: opts.hears,
        body: { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: content }], ...(opts.code ? { tools: [{ codeExecution: {} }] } : {}),
          generationConfig: { maxOutputTokens: room, ...(opts.code || opts.words ? {} : { responseMimeType: 'application/json' }), ...(effort ? { thinkingConfig: { thinkingLevel: effort } } : {}) } } });
      let room = opts.most || ROOM, r = await send(opts.effort || '', room);
      if (roomy(r) && room > SMALL) r = await send(opts.effort || '', room = SMALL);
      if (r.status === 400 && opts.effort) r = await send('', room);
      const got = r.status === 200 && r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content ? r.data.candidates[0].content.parts || [] : [];
      const ran = p => !!(p.codeExecutionResult || p.code_execution_result);
      let after = -1; got.forEach((p, i) => { if (ran(p)) after = i; });      // what it said before its last run is not the answer
      const said = (from) => got.filter((p, i) => !p.thought && i > from).map(p => p.text || '').join('');
      const text = said(after).trim() ? said(after) : said(-1);
      const u = (r.data && r.data.usageMetadata) || {};     // the thinking is billed as output; what its tool handed back to it, as input
      const took = used(N(u.promptTokenCount || 0) + N(u.toolUsePromptTokenCount || 0), N(u.candidatesTokenCount || 0) + N(u.thoughtsTokenCount || 0), { cached: u.cachedContentTokenCount }), runs = got.filter(ran).length;
      if (took && runs) took.runs = runs;
      return text.trim() && !r.cut ? { text, used: took } : { ...fault(r.status === 200 ? 500 : r.status === 400 ? 401 : r.status, 'Google', r && r.data, r.status === 200 ? ((((r.data || {}).candidates || [])[0] || {}).finishReason) || '' : undefined), ...(took ? { used: took } : {}) };
    }
  }
};

// The answer an AI was asked for, read from what it wrote: { title, summary, ideas: [{ title, text }] }. An answer that
// is not that shape is taken as it is: its first line the title, the rest the summary, with no ideas of its own.
function planOf(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim(), line = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
  const body = (v, most) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most);
  let j = null;
  const bare = words.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = bare.indexOf('{'), b = bare.lastIndexOf('}');
  if (a >= 0 && b > a) { try { j = JSON.parse(bare.slice(a, b + 1)); } catch (e) { j = null; } }
  if (j && typeof j === 'object' && (j.title || j.summary)) {
    const ideas = (Array.isArray(j.ideas) ? j.ideas : []).map(x => ({ title: line(x && x.title, 140), text: body(x && x.text, 2500) })).filter(x => x.title || x.text).slice(0, MOST_IDEAS);
    const code = /^[a-z]{2}$/.test(String(j.language || '').trim().toLowerCase()) ? String(j.language).trim().toLowerCase() : '';      // the language the AI says it wrote in
    // the pictures it asks to be made: words to make each from, a caption, and which idea it belongs to (none: the lead)
    // (one that changes a picture or a video of the conversation, or goes on from it, says which: `from`, its @name, with `change` or `extend`)
    const piece = x => { const from = line(x && x.from, 80).replace(/^@/, ''), change = body(x && x.change, 2000), extend = body(x && x.extend, 2000); return { prompt: body(x && x.prompt, 2000) || change || extend, caption: line(x && x.caption, 200), idea: Number.isInteger(x && x.idea) ? x.idea : -1, ...(from && (change || extend) ? { from, change, extend } : {}) }; };
    const pictures = (Array.isArray(j.pictures) ? j.pictures : []).map(piece).filter(x => x.prompt).slice(0, MOST_PICTURES);
    const videos = (Array.isArray(j.videos) ? j.videos : []).map(x => ({ ...piece(x), seconds: clip(x && x.seconds) })).filter(x => x.prompt).slice(0, MOST_VIDEOS);
    return { title: line(j.title, 140) || line(j.summary, 140), summary: body(j.summary, 1500), ideas, shaped: true, language: code, pictures, videos,
      notebook: typeof j.notebook === 'string' ? body(j.notebook, 2000) : '' };      // an answer written as a custom agent hands back its notebook (apps/7694826.js)
  }
  const [first, ...rest] = words.split('\n');
  return { title: line(first, 140), summary: body(rest.join('\n'), 6000), ideas: [], shaped: false, pictures: [], videos: [] };
}
const clock = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

// A Follow link that keeps keys. Its value is {"c": [the member's connections to the app, in order]}, each
// {"i": its id, "k": the key, "m": the model, "n": the name its member gave it, "t": when it was made}. The oldest are written as {"k": the key, "m": the model}, one connection, which reads as the first.
const connsOf = v => { let j = null; try { j = JSON.parse(v); } catch (e) { return []; }
  if (!j) return [];
  if (Array.isArray(j.c)) return j.c.filter(c => c && c.k).map((c, n) => ({ i: String(c.i || n + 1), k: String(c.k), m: String(c.m || ''), n: String(c.n || ''), t: Number(c.t) || 0 }));
  return j.k ? [{ i: '1', k: String(j.k), m: String(j.m || ''), n: '', t: 0 }] : []; };
/* ---------- an AI app the ledger gives an address ----------
   Any service that speaks OpenAI's Chat Completions is an AI app once the ledger says where it is: a user under @AIApps
   whose link under @AIEndpoint holds its address (a field of the profile every AI app takes, typed by an administrator in
   that app's editor). Nothing here names such a service: adding one is adding a user. Where the app is placed under
   @AIEndpointOwn instead, each member gives the address of a service of their own when they connect, and it is kept with
   their key, as one private value. Either way the address is asked through outbound.js, which asks no address inside this
   site's own network. Like @OpenRouter these are `open`: the ledger does not mirror their list of models.
   In a test, AI_BASE_ENDPOINTS names a stand-in for an address: "https://the.address/v1=http://127.0.0.1:4011/compat/v1". */
const standIns = () => String(process.env.AI_BASE_ENDPOINTS || '').split(',').map(x => x.trim().split('=')).filter(x => x.length === 2 && x[0] && x[1]).map(([a, b]) => [a.replace(/\/+$/, ''), b.replace(/\/+$/, '')]);
const toEndpoint = (url, opts) => { for (const [from, to] of standIns()) if (url === from || url.startsWith(from + '/') || url.startsWith(from + '?')) return call(to + url.slice(from.length), opts); return outbound.call(url, opts); };
const WRITES_TEXT = id => !SPOKEN.test(id) && !/(embed|rerank|moderation|whisper|tts|dall-e|image|guard)/i.test(id);
const compat = new Map(), owns = new Map();
function compatible(who, address) {
  const k = who + ' ' + address, had = compat.get(k); if (had) return had;
  const svc = { ...openaiLike(who, '', address, WRITES_TEXT, [], 'max_tokens', null, null, { via: toEndpoint }), catalog: undefined, open: true, where: '', starts: '', address };
  if (compat.size > 500) compat.clear();
  compat.set(k, svc);
  return svc;
}
// a member's own service: what is kept as the key is its address, a space, and its key
function ownAddress(who) {
  const had = owns.get(who); if (had) return had;
  const to = k => { const t = String(k), i = t.indexOf(' '), address = i > 0 ? outbound.endpoint(t.slice(0, i)) : null; return address ? { svc: compatible(who, address), key: t.slice(i + 1) } : null; };
  const none = () => ({ error: Sx('SayThisConnectionHoldsNoAddressToAskRemoveItAnd2jme', "This connection holds no address to ask. Remove it, and connect again with the address of your service") });
  const svc = { ...openaiLike(who, '', 'https://address.invalid', WRITES_TEXT, [], 'max_tokens'), catalog: undefined, open: true, own: true, where: '', starts: '',
    models: async k => { const t = to(k); return t ? t.svc.models(t.key) : none(); },
    ask: async (k, ...rest) => { const t = to(k); return t ? t.svc.ask(t.key, ...rest) : none(); },
    pickMedia: async () => '', draw: async () => none(), film: async () => none(),
    hostOf: k => { const t = String(k), i = t.indexOf(' '); try { return i > 0 ? new URL(t.slice(0, i)).host : ''; } catch (e) { return ''; } } };
  if (owns.size > 200) owns.clear();
  owns.set(who, svc);
  return svc;
}

/* An answer a restart cut off. What the server that stops leaves at the post of an answer still with its maker is the kind of
   trouble a @FailedAnswer link says (harness.js, stopSays):
     `again`      it is asked once more by the server that follows (cutRuns, askAgain, in the module below);
     `againloop`  the same, for an answer a loop's run asked for: it is asked again as that loop asks it (server.js, answersDue);
     `restart`    it is not asked again.
   These two rules need no ledger, so they stand here, where a test reads them (ai.again.test.js). */
const CUT = { again: 'again', loop: 'againloop', over: 'restart' }, CUT_ASKED_WITHIN = 1800000;      // one not taken up within half an hour is not asked again: its writer has moved on
// Which of the three one answer under way gets. a: { me, post, once, plain } as answer() keeps it; rerun: the posts of the
// loops whose run this stop cut off.
//   An answer of its own to a post is asked again, once. The orders of a ranking, the parts of a team, the steps of a
//   workflow, an answer on its way to a batch or back from one, and one that stood in for another belong to a run that is
//   not taken up in the middle; a post written through a key is its program's to send again; and an answer already asked
//   again is not asked a third time.
//   An answer a loop asked for is asked again where the loop's run had ended. Where the run itself is cut off, the server
//   that follows makes the whole run again, and that run asks; and one whose run told its agent what cannot be told a
//   second time (me.loopOnce) is left.
const cutModel = m => String(m || '').replace(/\s+/g, '');      // a model as its note names it: without a space (failedAt)
// The answers still on their way, of those asked: one that the ledger notes as not given since it was asked is over, though this server
// may be busy yet with what follows (another app in its place). A page that read the note of it reads no more of it, so it is told so at once.
// `asked`: { app, model, since }; `rows`: the notes, { app, value, time }. The two clocks may differ by a quarter of a second
const stillComing = (asked, rows) => asked.filter(x => !rows.some(r => N(r.app) === x.app && harness.stopRead(r.value).model === cutModel(x.model) && new Date(r.time) >= x.since - 250));
const cutKind = (a, rerun = new Set()) => a.once || !a.plain ? CUT.over : !a.me.viaLoop ? CUT.again : a.me.loopOnce || !a.me.loopTag || rerun.has(N(a.post.id)) ? CUT.over : CUT.loop;
// The notes to take up, as runs: one for a member, a post and a kind (a loop's post published by hand is answered as any
// post is, so one post can have a run of each). rows: { id, member, post, app, value, domain, time, hashtag }, oldest first.
// → [{ member, site, post, hashtag, loop, asks: [{ link, app, model, late }], twice: [the links that note one of them a second time] }]
const cutGroups = (rows, now = Date.now()) => {
  const runs = new Map();
  for (const r of rows) { const { model, why: kind } = harness.stopRead(r.value);
    if ((kind !== CUT.again && kind !== CUT.loop) || !model) continue;      // (a note that names no model is no answer to ask)
    const loop = kind === CUT.loop, k = r.member + ':' + r.post + ':' + loop;
    if (!runs.has(k)) runs.set(k, { member: N(r.member), site: N(r.domain), post: N(r.post), hashtag: r.hashtag, loop, asks: [] });
    const run = runs.get(k);
    if (!run.asks.some(a => a.app === N(r.app) && a.model === model)) run.asks.push({ link: N(r.id), app: N(r.app), model, late: now - new Date(r.time).getTime() > CUT_ASKED_WITHIN });
    else run.twice = [...(run.twice || []), N(r.id)]; }
  return [...runs.values()];
};
module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', readers = OPEN_TO_ALL, media, filesOf, filesAmong = async () => new Map(), context, settings, keepFile, openBody = async row => row.body, acts = null, pms = null, freeHandle, scores = null, admins = () => [], log = () => {}, alert = null, answered = null, writePool = null, usersContext = async _o => null, home = () => ({ id: 1 }) }) => {      // usersContext: what a post's named users hold, told to an answer (apps/7723776.js)      // alert(site, me, rows): a spend alert, emailed (server.js); writePool: the connections answers are written through (below, wpool)
  const { Say, Refuse } = pub;
  // what an AI is told beyond the post it answers: its member's instructions, skills, memory and knowledge, each a post (brief.js)
  const brief = require('./brief')({ q, pub, idsOf, readers, openBody, admins, log, projects: me => teams.told(me), agents: me => agents.usable(me), uses: a => agents.usesOf(a), named: o => usersContext(o), connections: o => connectionsLine(o) });
  // AI Features (apps/3895805.js): what a member's connected AI does for them by itself, each a user under @AIFeatures and a
  // hidden type of link from the member to whoever does it for them, or to @AIFeatureOff Context Hub (apps/7694814.js): what an
  // answer was told is noted at each of those posts, and a member switches a post of context off
  const previewRules = require('./sendpreview'), previewWrites = previewRules({ q, idsOf, brief, log: line => log('[sendpreview] ' + line) });      // Send Preview: what a draft would be answered with, and what its writer leaves out for it
  const threads = require('./threadmemory');                   // Thread Memory: the rules that need no ledger
  const hub = require('./apps/7694814')({ q, idsOf, write: work => write(work), brief, VOID, Say, Refuse, log: line => log('[contexthub] ' + line), readAs: (row, me) => readAs(row, me), around: (me, id) => toldAround(me, id), answered: (me, id) => answeredFor(me, [id]),
    threads: { list: me => threadList(me), shown: (me, id) => threadShown(me, id), save: (site, me, body) => threadSave(site, me, body), on: async me => !!(await features.doerOf(me, threads.BORN.feature).catch(() => null)) } });
  // Custom Agents with Agent Notebooks (apps/7694826.js): a user its member made answers as an agent, with a model, a context and a notebook of its own
  const agentRules = require('./apps/7694826');
  const agents = agentRules({ q, idsOf, madeFrom: id => madeFrom(id), fromLines: ids => fromLines(ids), write: work => write(work), add: (...a) => add(...a), freeHandle, features: { resolve: (...a) => features.resolve(...a), choiceId: (...a) => features.choiceId(...a), choices: (...a) => features.choices(...a) },
    readAs: (row, me) => readAs(row, me), keep: (site, me, o) => kept(site, me, o), forAlone: me => forAlone(me), publish: (site, me, text) => pub.publish(pool, q, { site, me, text }), USER, VOID, Say, Refuse,
    kindIds: async () => Object.values(await brief.kinds()).map(k => k.id), paidAs: id => paidAs(id), log: line => log('[agents] ' + line),
    connections: async me => (acts && typeof pms.overview === 'function' ? (await pms.overview(me)).filter(c => c.own && c.ready).map(c => ({ id: c.id, handle: c.handle, name: c.name, service: c.service })) : []) });
  // Who answers as an agent for this member: an AI model they connected; where they have none, one shared with a team the agent is shared with
  async function agentDoer(me, ag) {
    const own = await agents.modelOf(me, ag); if (own || !(ag.teams || []).length || me.viaKey || me.viaLoop) return own;
    const shared = await sharedFor(me, ag.teams), all = await apps(), to = await agents.chosen(me, ag);
    // (what was chosen is an AI app, or one version of it: the app that lists it, and the name its maker gives the model)
    const [of] = to && !shared.has(to) ? await q(`SELECT lv.user_in AS app, lu.value AS model FROM mench.links lu JOIN mench.users v ON v.id = lu.user_in AND ${BORN('v')} LIKE '%versions' JOIN mench.links lv ON lv.user_out = v.id AND lv.type = lu.type AND lv.post_in IS NULL AND lv.post_out IS NULL
      WHERE lu.user_out = $1 AND lu.type = $2 AND lu.post_in IS NULL AND lu.post_out IS NULL LIMIT 1`, [to, INCLUDE]) : [], id = shared.has(to) ? to : of && shared.has(N(of.app)) ? N(of.app) : [...shared.keys()][0], app = all.find(a => a.id === id); if (!app) return null;
    return { app, model: of && N(of.app) === id ? String(of.model || '') : '', how: 'shared', handle: app.handle, name: app.name };
  }
  const featuresOf = require('./apps/3895805');
  const features = featuresOf({ q, idsOf, write: work => write(work), add: (...a) => add(...a), apps: () => apps(), connections: me => connections(q, me), versions: app => versions(app), auto: (me, weight) => autoPick(me, weight, { ask: false }), did: (me, ids) => didBy(me, ids), VOID, Say, Refuse });
  // the line that limits a post to one member (;@Handle, as a private post is written), or '' on a ledger that has no such
  // type of link: what an AI made of a member's draft is never kept where others could read it
  const forAlone = async me => { const mark = (await marks()).mark(27984); return mark ? mark + me.handle : ''; };
  // what a new connection says of the member's default AI: { name (Default AI's own), now: { handle, name }, mine (this app is it), first (it became so by being the first) }
  async function defaultSays(me, app) {
    const d = await features.defaultOf(me).catch(() => null), [u] = await q(`SELECT name, handle FROM mench.users WHERE id = $1`, [(await idsOf(q, ['defaultai'])).defaultai || 0]);
    return d && u ? { name: u.name || u.handle, handle: u.handle, now: { handle: d.handle, name: d.name }, mine: d.app.id === app.id, first: d.how === 'first' } : undefined;
  }
  // who does a feature for a member, with the key and the model it is asked with: { app, h: { key, model, conn }, how } or null.
  // A version they chose that their key can no longer use is done by its app, with the model it answers with today.
  async function featureDoer(me, born, size = {}) {
    const d = await features.doerOf(me, born); if (!d) return null;
    if (d.how === 'auto') return autoPick(me, d.weight, size);
    const h = await held(q, me, d.app.id); if (!h) return null;
    const can = d.model ? await offered(me, d.app, h.key) : null;
    return { app: d.app, h: { key: h.key, model: d.model && (!can || has(can, d.model)) ? d.model : await latest(me, d.app, h), conn: h.conn }, how: d.how };
  }
  // Who does a feature its member left to @Auto: by its rules (apps/5705432.js), the lowest cost of the models their keys offer
  // that is good enough for work of that weight. { app, h, name, cost: what one use is taken to cost } or null where none can.
  // `ask` false (AI Settings, which only says who it would be): no maker is asked what a key offers, so the page does not wait for six of them
  async function autoPick(me, weight, { chars = 0, files = 0, videos = 0, ask = true } = {}) {
    const f = await fields(), set = await harnessOf(me);
    const r = route.choose(await candidates(me, f, new Set(), null, ask), { policy: set.policy === 'lowest' ? 'lowest' : 'balanced', weight, need: route.needs({}, { videos }), est: route.estimate(weight, chars, files), cap: set.answer });
    return r && r.pick ? { app: r.pick.the, h: r.pick.h, name: r.pick.name, cost: r.cost, how: 'auto' } : null;
  }
  // What each of these features did for a member in the last 30 days, from the notes it left: Map(the feature's id → { times, cost: US dollars, last })
  async function didBy(me, ids) {
    const f = await fields(), usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, out = new Map(); if (!ids.length) return out;
    for (const r of await q(`SELECT k.user_in AS feature, count(*)::int AS times, max(c.time) AS last, coalesce(sum(n.v), 0)::float8 AS cost
        FROM mench.links k JOIN mench.links a ON a.post_in = k.post_in AND a.user_in = $1 AND a.user_out IS NULL AND a.post_out IS NULL AND a.value = ANY($2) JOIN mench.chains c ON c.id = k.post_in
          LEFT JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.links l WHERE l.post_in = k.post_in AND l.user_in = $4 AND l.user_out IS NULL AND l.post_out IS NULL) n ON true
        WHERE k.user_in = ANY($3::bigint[]) AND k.post_in IS NOT NULL AND k.user_out IS NULL AND k.post_out IS NULL AND c.time >= now() - interval '30 days' GROUP BY 1`, [me.id, PAYS, ids, usd ? usd.id : 0])) out.set(N(r.feature), { times: N(r.times), cost: Math.round(N(r.cost) * 1e6) / 1e6, last: r.last });
    return out;
  }
  const RULES = new Set([...Object.values(harness.BORN), ...Object.values(guardRules.BORN), CUT.again, CUT.loop]);      // what held an answer back that is no trouble: its member's own limit or rule, or a restart after which it is asked again
  /* What came of the answers asked for in the last hours, by everybody (Test Cases, apps/3904955.journeys.js): `came`, how many seconds
     after its note each arrived (null where the note is older than that: a loop's, or a reply further down), and `missed`, each with what stopped it as the ledger has it (credit, busy, key, error ...). What a
     member's own limit or rule held back is neither: it did what they asked of it. */
  async function lately(hours = 24) {
    const [from] = await q(`SELECT id FROM mench.chains WHERE time > now() - make_interval(hours => $1) ORDER BY time LIMIT 1`, [hours]); if (!from) return { came: [], missed: [] };
    const came = await q(`SELECT DISTINCT ON (k.post_in) CASE WHEN r.post_out >= $1 THEN extract(epoch FROM a.time - n.time)::float8 END AS after FROM mench.links k JOIN mench.links r ON r.post_in = k.post_in AND r.type = $3 AND r.post_out IS NOT NULL
      JOIN mench.chains a ON a.id = k.post_in JOIN mench.chains n ON n.id = r.post_out WHERE k.id >= $1 AND k.value = ANY($2) AND k.user_out IS NULL AND k.post_out IS NULL`, [from.id, PAYS, REPLY]);
    const type = (await idsOf(q, [harness.BORN.failed]).catch(() => ({})))[harness.BORN.failed];
    const missed = type ? await q(`SELECT l.value FROM mench.links l WHERE l.id >= $1 AND l.type = $2`, [from.id, type]) : [];
    return { came: came.map(r => (r.after === null ? null : N(r.after))), missed: missed.map(r => ({ kind: String(r.value || '').split(' ').pop() })).filter(m => !RULES.has(m.kind)) };
  }
  // Guardrails (guard.js): what a member set in their @AIGuardrails profile, and the masks of one answer. Read before
  // anything is sent for them. Where it cannot be read nothing is sent: a rule is not skipped.
  const guard = guardRules({ q, idsOf, PLACED, log });
  // (a team keeps to what the teams above it set, as with their instructions: brief.js)
  const guardOf = async (me, spaces = []) => { const set = await guard.of(me, [...new Set(spaces.flatMap(w => [w.id, ...teams.above(teams.held(), w.id)]))]); return { set, mask: guardRules.masker({ kinds: set.kinds, words: set.words }), field: k => (set.users[k] || {}).name || '', born: k => guardRules.BORN[k] }; };
  // A link of the hidden type @FailedAnswer: the member at the post an app was asked and did not answer, or a rule stopped.
  // `took`: { used, cost }, what its service had counted by then, which its member pays for as for any answer. Where the key was
  // another's, shared with the team the note is for, what it took stands on a link of theirs (`payer`), since they pay for it.
  // With no post (`postId` 0) it is a question no note asked, at the app itself: a new model tried, a reading for an AI feature
  const failedAt = async (site, me, postId, appId, model, kind, took = null, payer = 0) => { try { const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!type) return;
    const said = took && took.used ? { input: took.used.input, output: took.used.output, cost: took.cost } : null, lent = !!said && !!payer && payer !== me.id;
    for (const [who, value] of [[me.id, harness.stopSays(model, kind, lent ? null : said)], ...(lent ? [[payer, harness.stopSays(model, 'lent', said)]] : [])])
      await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_post_out => $6, p_num => $7, p_value => $8)`, [site.id, me.id, type, who, postId ? null : appId, postId || null, appId, value]);
    if (said) for (const id of [me.id, payer]) { paid.delete(id); eachPaid.delete(id); } } catch (e) { log('[ai] what stopped an answer to post ' + postId + ' was not noted: ' + String(e && e.message).slice(0, 120)); } };
  // Is this a model its maker offers no more? Asked only where it answered that it knows no such model: its list of models costs
  // nothing. { instead } says the same model as it is offered now, where a free or cheaper form of it is what ended
  const withdrawn = async (app, key, model, got) => { if (!got || got.how !== 'status 404' || !app.service.models) return null;
    const list = await app.service.models(key).catch(() => null), all = (list && !list.error && list.models) || []; if (!all.length || has(all, model)) return null;
    const plain = String(model).replace(/:[a-z]+$/i, ''); return { instead: plain !== model && all.includes(plain) ? plain : '' }; };
  // What one use of a version cost in US dollars: as its service said, or at the ledger's prices. Null where it has no price there
  const costNow = async (f, id, u) => { if (!u || !f || !f.usd) return null; if (u.cost !== undefined) return u.cost;
    const p = await priceOf(f, id), s = u.searches ? await searchPrice(f) : null, c = p && p.currency === N(f.usd.id) ? costOf(p, { ...u, searches: 0 }) : null; return c === null ? null : c + (s ? s.search * u.searches : 0); };
  const last = new Map();                                    // member:app → how the latest answer went, for the member's own eyes (kept in memory only)
  const asked = often();                                     // answers an hour for one member
  const tries = often();                                     // keys tried an hour for one member: a wrong key is not guessed at
  const picking = often();                                   // answers picked as the best, or let go, an hour for one member
  // A post is one question, however many models it is asked of. The limit is 60 questions an hour for one member, and
  // counted once for every model asked, a post that names every version (44) would take 44 of the 60. So everything one
  // post sets off (each model, each part of a team, each step of a workflow, each order of a ranking) asks through one
  // turn, counted once. What it costs is held by the member's budgets, as it always was.
  const turnOf = me => harness.turn(() => asked(me.id, 60));
  const manySays = () => Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl59xk', "That is a lot of questions in one hour. Try again a little later");

  // The AI apps the ledger gives an address: app id → the address under @AIEndpoint, or '' where the app is placed under
  // @AIEndpointOwn and each member gives their own.
  const endpoints = () => made('the addresses of the AI apps', async () => {
    const B = harness.BORN, at = await idsOf(q, [B.endpoint, B.endpointOwn]), by = new Map(), ids = Object.values(at);
    if (ids.length) for (const r of await q(`SELECT user_in, user_out, value FROM mench.links WHERE user_in = ANY($1::bigint[]) AND type = ANY($2) AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [ids, PLACED])) {
      const app = N(r.user_out);
      if (N(r.user_in) === at[B.endpointOwn]) { if (!by.has(app)) by.set(app, ''); continue; }
      const address = outbound.endpoint(String(r.value || '').split('\n')[0]);
      if (address) by.set(app, address);
    }
    return by;
  });
  // The AI apps whose makers answer in batches (@Batch): app id → the share of its list price a batch costs, read from
  // the value of the link that places the app under @Batch ("50%").
  const batchOf = () => made('the batches of the AI apps', async () => {
    const id = (await idsOf(q, [harness.BORN.batch]))[harness.BORN.batch], by = new Map();
    if (id) for (const r of await q(`SELECT user_out, value FROM mench.links WHERE user_in = $1 AND type = ANY($2) AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [id, PLACED])) {
      const m = /^\s*(\d{1,3}(?:\.\d+)?)\s*%/.exec(String(r.value || '')), share = m ? N(m[1]) / 100 : NaN;
      if (share > 0 && share <= 1) by.set(N(r.user_out), share);
    }
    return by;
  });
  // The code sandbox: the apps placed under @CodeSandbox on the ledger whose service here knows how to ask for its maker's
  // sandbox.
  const sandboxOf = () => made('the code sandboxes', async () => {
    const id = (await idsOf(q, [harness.BORN.sandbox]))[harness.BORN.sandbox], by = new Set();
    if (id) for (const r of await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = ANY($2) AND post_in IS NULL AND post_out IS NULL`, [id, PLACED])) by.add(N(r.user_out));
    return by;
  });
  // The list of AI commands (harness.js): the user @AIApps holds that was born @AICommands. The users under it are what a
  // post references beside its AI apps to change how they answer. Found by its birth.
  const commandsId = async () => N((await idsOf(q, [harness.BORN.commands]))[harness.BORN.commands]) || 0;
  // The AI apps as the ledger lists them, in its order, with whether this code can speak to each. After them, the AI
  // commands in their own order (`command`): a command is no app, and what each does is known by the handle it was born
  // with, as it was while they stood among the apps. The list of commands itself is neither, and is left out. A user
  // the ledger places under both is said once, as the list of apps has it.
  // `beside`: a command that only says something beside an AI app (how heavy the post is, what the model must be able
  // to do, how it is to answer, that a loop's answer is emailed). It is no AI app, so wherever AI apps are listed to be
  // connected, followed or asked (All Agents, Connectors, who to follow, the Agent Card) it is no entry of the list, and a
  // message or a ranking that names it alone names no AI app. A command this code knows nothing of is one: a source placed
  // under @AICommands whose skill says what the model is told (commands.js). In a note with no AI beside it, the writer's
  // Default AI answers.
  // `of`: the list of which one holds at a time, that the ledger places the command under (@AIAnswerLength): of two of them
  // in a note, the one written last
  async function listsOfOne(ids) {
    const by = new Map(ids.map(id => [id, 0])), effort = (await idsOf(q, ['aireasoningeffort'])).aireasoningeffort || 0;
    for (const r of ids.length ? await q(`SELECT l.user_out AS id, min(l.user_in) AS list FROM mench.links l JOIN mench.links s ON s.user_in = $3 AND s.user_out = l.user_in AND s.type = $2 AND s.post_in IS NULL AND s.post_out IS NULL
        WHERE l.user_out = ANY($1::bigint[]) AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL GROUP BY 1`, [ids, INCLUDE, SINGLE]) : []) by.set(N(r.id), N(r.list));
    for (const [born, id] of Object.entries(await idsOf(q, Object.keys(harness.TWINS)))) if (effort && by.has(N(id))) by.set(N(id), N(effort));      // Deep Thinking and Quick Answer are two of the efforts, by an older name (TWINS)
    return by;
  }
  const apps = async () => (await made('the AI apps', appsRead)).map(a => ({ ...a }));
  async function appsRead() {
    const named = await endpoints(), given = u => named.has(N(u.id)) ? (named.get(N(u.id)) ? compatible(u.name || u.handle, named.get(N(u.id))) : ownAddress(u.name || u.handle)) : null;
    const list = await commandsId(), seen = new Set();
    const rows = (await q(`SELECT u.id, u.handle, ${BORN('u')} AS born, u.name, u.cover, u.bio, (l.user_in = $3) AS command FROM mench.links l JOIN mench.users u ON u.id = l.user_out
        WHERE l.type = $2 AND l.user_in = ANY($1::bigint[]) AND u.id <> $3 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY (l.user_in = $3), ${ledgerOrder.UNDER('l')}`, [[AI_APPS, list].filter(Boolean), INCLUDE, list]))
      .filter(u => !seen.has(N(u.id)) && seen.add(N(u.id))), one = await listsOfOne(rows.filter(u => u.command).map(u => N(u.id)));
    const starts = new Set([harness.BORN.batch, harness.BORN.team, harness.BORN.flow, harness.BORN.sandbox, harness.BORN.rank, harness.BORN.auto, EVERY, 'defaultai', ...Object.keys(MAKES)]);      // what does something by itself, or has a flag of its own
    return rows.map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.bio || '', command: u.command === true || undefined, asks: harness.ASKS[u.born] || arenaRules.ASKS[u.born] || undefined, emails: u.born === harness.BORN.emails || undefined, beside: !!(harness.ASKS[u.born] || arenaRules.ASKS[u.born]) || u.born === harness.BORN.emails || (u.command === true && !starts.has(u.born) && N(u.id) !== ALL && !SERVICES[N(u.id)] && !SERVICES[u.born]) || undefined, of: (u.command === true && one.get(N(u.id))) || undefined, all: N(u.id) === ALL || undefined, every: u.born === EVERY || undefined, makes: MAKES[u.born] || undefined, auto: u.born === harness.BORN.auto || undefined, dflt: u.born === 'defaultai' || undefined, batch: u.born === harness.BORN.batch || undefined, team: u.born === harness.BORN.team || undefined, flow: u.born === harness.BORN.flow || undefined, sandbox: u.born === harness.BORN.sandbox || undefined, rank: u.born === harness.BORN.rank || undefined, born: u.born, service: SERVICES[N(u.id)] || SERVICES[u.born] || given(u) }));
  }
  // The versions of an app, as the ledger lists them: the users under its list of versions (the user under the app whose
  // handle ends in "Versions"), in the list's order, newest first. Each answers as one model: the model id is the value of
  // the link that lists it, or, for a version written as a model first answered, its name.
  const versions = async app => (await made('the versions of ' + app.id, () => versionsRead(app))).map(v => ({ ...v }));
  async function versionsRead(app) {
    return (await q(`SELECT u.id, u.handle, u.name, u.cover, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out
      JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $2 AND lu.post_in IS NULL AND lu.post_out IS NULL JOIN mench.users u ON u.id = lu.user_out
      WHERE lv.user_in = $1 AND lv.type = $2 AND lv.post_in IS NULL AND lv.post_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lv.id, ${ledgerOrder.UNDER('lu')}`, [app.id, INCLUDE]))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', model: String(u.model || '') })).filter(v => v.model && !GENERIC(v.model));
  }
  // The models an app makes pictures or video with, as the ledger lists them: the users under its list of image or video
  // models (@GrokImageModels, @GeminiAIVideoModels...), best first, each with its model id as the value of the link that lists it.
  async function mediaOf(app, kind) {
    return (await q(`SELECT u.id, u.handle, u.name, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out
      JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $2 AND lu.post_in IS NULL AND lu.post_out IS NULL JOIN mench.users u ON u.id = lu.user_out
      WHERE lv.user_in = $1 AND lv.type = $2 AND lv.post_in IS NULL AND lv.post_out IS NULL AND ${BORN('v')} LIKE $3 ORDER BY lv.id, ${ledgerOrder.UNDER('lu')}`, [app.id, INCLUDE, kind === 'video' ? '%videomodels' : '%imagemodels']))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, model: String(u.model || '') })).filter(v => v.model);
  }
  /* Who hears a reply to this note, for the window of a reply, which says it before anything is written (page/composer.js).
       by       the AI that answers it, because it wrote the note or the answer the note is an idea of: null where a person did, or
                where the member has not connected it (`not`: that AI). The agent, where the answer was written as one
       others   the AIs that answered the same question for this member, each one press away
       off      the member chose that a reply asks only what it references
       notes    how many notes of the conversation the one that answers is told */
  const handleOf = async born => { const id = (await idsOf(q, [born]))[born], [u] = id ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [id]) : []; return u ? u.handle : ''; };
  async function whoHears(me, id) {
    const conns = me && me.id && !me.viaKey ? await connections(q, me) : []; if (!conns.length) return null;
    const over = await talk.up(id, 60), whole = over[0] && over[0].how === 'holds' ? over[0].id : 0, at = whole || N(id), all = await apps();
    const [p] = await q(`SELECT creator FROM mench.posts WHERE id = $1`, [N(id)]); if (!p) return null;
    const face = async ids => (ids.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [ids]) : []).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }));
    const plan = replying.plans([N(p.creator)], [...await writersOf([N(p.creator)], all), ...all.filter(a => a.service && a.id === N(p.creator)).map(a => ({ id: a.id, handle: a.handle, name: a.name, app: a.id, kind: 'chat', model: '', listed: true }))]);
    const theirs = await sharedFor(me, await spacesFor(me, at)), on = appId => conns.some(c => c.app === N(appId)) || theirs.has(N(appId));
    const w = plan.find(x => on(x.app)) || plan[0] || null, agent = w ? await agents.asked(me, 0, [], [N(id), at]).catch(() => null) : null;
    const [who] = agent ? [agent] : w ? await face([w.how === 'version' ? w.id : w.app]) : [], small = u => ({ handle: u.handle, name: u.name, cover: u.cover });
    // the question: what the answer answers; or this very note, where a person wrote it
    const asked = w ? N((over[whole ? 1 : 0] || {}).id) : N(id);
    const rows = asked ? await q(`SELECT DISTINCT b.creator FROM mench.links r JOIN mench.posts b ON b.id = r.post_in WHERE r.post_out = $1 AND r.type = $2 AND r.user_in IS NULL AND r.user_out IS NULL AND b.id <> $5
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = b.id AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($4))`, [asked, REPLY, me.id, ASKS, at]) : [];
    const wrote = await writersOf(rows.map(r => N(r.creator)).filter(x => x !== N(p.creator)), all), others = [];
    for (const v of wrote) if (v.kind === 'chat' && v.listed && !others.some(o => o.id === v.id) && on(v.app)) others.push(v);
    return { by: w && on(w.app) && who ? small(who) : null, not: w && !on(w.app) && who ? small(who) : undefined, others: (await face(others.slice(0, 12).map(o => o.id))).map(small), none: await handleOf(harness.BORN.followUpsOff), off: !(await harnessOf(me)).followUps || undefined, notes: Math.min(talks.MOST.notes, over.filter(r => r.how !== 'holds').length + 1) };
  }
  // What the ledger says of the writers of posts that are replied to (replies.js): every list of an AI app that holds, or
  // ever held, one of them. Read from the chains, which keep a place that was taken back since: a version its app has
  // taken off its list still wrote its posts, and a reply to one of them is still a reply to that app. `listed`: on that
  // list today. `model`: the value of its newest place there, or its name, as the lists themselves have it.
  async function writersOf(ids, all) {
    const of = (all || []).filter(a => a.service).map(a => a.id);
    if (!ids.length || !of.length) return [];
    return (await q(`SELECT DISTINCT ON (c.user_out, c.user_in) c.user_out AS id, u.handle, u.name, lv.user_in AS app, ${BORN('v')} AS list, coalesce(nullif(c.value, ''), u.name) AS model,
        EXISTS (SELECT 1 FROM mench.links lu WHERE lu.user_in = c.user_in AND lu.user_out = c.user_out AND lu.type = $3 AND lu.post_in IS NULL AND lu.post_out IS NULL) AS listed
      FROM mench.chains c JOIN mench.users u ON u.id = c.user_out JOIN mench.users v ON v.id = c.user_in
      JOIN mench.links lv ON lv.user_out = v.id AND lv.type = $3 AND lv.post_in IS NULL AND lv.post_out IS NULL
      WHERE c.type = $3 AND c.user_out = ANY($1::bigint[]) AND lv.user_in = ANY($2::bigint[]) AND c.post_in IS NULL AND c.post_out IS NULL
        AND (${BORN('v')} LIKE '%versions' OR ${BORN('v')} LIKE '%imagemodels' OR ${BORN('v')} LIKE '%videomodels')
      ORDER BY c.user_out, c.user_in, c.id DESC`, [ids, of, INCLUDE]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, app: N(r.app), kind: /imagemodels$/.test(String(r.list)) ? 'image' : /videomodels$/.test(String(r.list)) ? 'video' : 'chat', model: String(r.model || ''), listed: r.listed === true }));
  }
  // The models a member's key can use with an app, asked of the service at most every ten minutes, and once however many ask
  // meanwhile. Null when it did not say. `ask` false: what it said last, and null where it was not asked yet: nobody waits
  const offers = new Map();
  async function offered(me, app, key, ask = true) {
    const k = me.id + ':' + app.id + ':' + key, had = offers.get(k), fresh = had && had.key === key && (had.asking || Date.now() - had.at < 600000);
    if (!ask) return had && had.key === key && had.models || null;
    if (fresh) return had.asking || had.models;
    const asking = Promise.resolve().then(() => app.service.models(key)).then(got => (got && !got.error ? got.models : null), () => null);
    if (offers.size > 5000) offers.clear();
    offers.set(k, { at: Date.now(), key, asking, models: had && had.key === key ? had.models : null });
    const models = await asking; offers.set(k, { at: Date.now(), key, models });
    return models;
  }
  // The latest version for this key: the first on the app's list the key can use. Without a list, or when the service
  // would not say what the key can use, the first on the list, then the model chosen when the key was connected.
  async function latest(me, app, h) {
    if (app.service && app.service.open && h.model) return h.model;      // a service whose list the ledger does not mirror (@OpenRouter, an address): the model its member chose
    const vs = await versions(app), can = await offered(me, app, h.key);
    const v = can ? vs.find(x => has(can, x.model)) : vs[0];
    return v ? v.model : GENERIC(h.model) && vs[0] ? vs[0].model : h.model;      // a shortcut the member once chose is routed to the app's first version
  }
  /* A member's connection to an AI app. A user of its own that its member names, made as every connection in Connectors
     is: placed under @PMSConnections (Connections), under the AI app and under the site it was made on. Its key is the
     value of its link under @AIAPIKey, a private value; the model it answers with, the value of its link under the app.
     One for each AI app a member connects. Following the app is a thing apart: unfollowing it leaves the connection be. */
  const follows = (run, me, appId) => run(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [FOLLOW, appId, me.id]);
  const at = async () => idsOf(q, ['PMSConnections', 'AIAPIKey']);
  const add = async (run, site, by, type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
    [N(site.id), by, type, c.user_in ?? null, c.user_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
  const live = (run, inId, outId) => run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [inId, outId, INCLUDE]);
  // the member's connections, one for each AI app they connected (the newest, should there be two): { id, handle, name, cover, app, key, model, since }
  async function connections(run, me) {
    const a = await at(), all = (await apps()).filter(x => x.service);
    if (!me || !a.pmsconnections || !a.aiapikey || !all.length) return [];
    const rows = await run(`SELECT c.id, c.handle, c.name, coalesce(c.cover, '') AS cover, p.user_in AS app, p.value AS model, k.value AS key, (SELECT bc.time FROM mench.chains bc WHERE bc.id = c.id) AS since
      FROM mench.links l JOIN mench.users c ON c.id = l.user_out AND c.creator = $3
        JOIN mench.links p ON p.user_out = c.id AND p.user_in = ANY($4::bigint[]) AND p.type = $2 AND p.post_in IS NULL AND p.post_out IS NULL
        JOIN mench.links k ON k.user_out = c.id AND k.user_in = $5 AND k.type = $2 AND k.post_in IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') <> ''
      WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY c.id DESC, k.id DESC`, [a.pmsconnections, INCLUDE, me.id, all.map(x => x.id), a.aiapikey]);
    const seen = new Set(), out = [];
    for (const r of rows) { if (seen.has(N(r.app))) continue; seen.add(N(r.app)); out.push({ id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, app: N(r.app), key: String(r.key), model: String(r.model || ''), since: r.since }); }
    return out;
  }
  // The member's key and model for an app, from their connection to it: { key, model, conn, handle, name }. Null when they have none.
  async function held(run, me, appId) {
    const c = (await connections(run, me)).find(x => x.app === N(appId));
    return c ? { key: c.key, model: c.model, conn: c.id, handle: c.handle, name: c.name } : null;
  }
  /* ---------- shared keys, and who an answer is billed to ----------
     A member shares a connection of theirs with a team by placing the team under the connection: a link only the
     connection's own maker writes, so nobody shares a key that is not theirs. A post that names that team, written by
     somebody who opens it (teams.js: placed in it, or in a team above it), is then answered with the shared key where its
     writer asks for that app or for @Auto. The key never leaves the server and is never shown, to the people of the team
     least of all. The answer says who asked, whose key paid, and who it is billed to, on its own post: the cost counts
     against the budgets of the member whose key it is, and of the team. */
  // the teams among these sources that this member opens, four at the most: [{ id, handle, name }]
  const spacesAmong = async (me, ids) => { const p = await teams.now(), { opens } = await teams.of(me); return [...new Set(ids.map(N))].filter(id => opens.has(id)).sort((a, b) => a - b).slice(0, 4).map(id => p.byId.get(id)).map(t => ({ id: t.id, handle: t.handle, name: t.name })); };
  // those a post names
  const spacesFor = async (me, postId) => (me ? spacesAmong(me, (await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL`, [postId])).map(r => r.user_in)) : []);
  // the connections shared with those teams: app id → { key, model, conn, handle, name, shared: { owner: { id, handle }, workspace: { id, handle, name } } }.
  // The member's own shared connection comes first, then the oldest share.
  async function sharedFor(me, spaces) {
    const out = new Map(), a = await at(), all = (await apps()).filter(x => x.service);
    if (!me || !spaces.length || !a.pmsconnections || !a.aiapikey || !all.length) return out;
    const rows = await q(`SELECT s.user_out AS wid, c.id, c.handle, c.name, c.creator, o.handle AS oh, p.user_in AS app, p.value AS model, k.value AS key
      FROM mench.links s JOIN mench.users c ON c.id = s.user_in AND s.creator = c.creator
        JOIN mench.links cl ON cl.user_in = $2 AND cl.user_out = c.id AND cl.type = $3 AND cl.post_in IS NULL AND cl.post_out IS NULL
        JOIN mench.links p ON p.user_out = c.id AND p.user_in = ANY($4::bigint[]) AND p.type = $3 AND p.post_in IS NULL AND p.post_out IS NULL
        JOIN mench.links k ON k.user_out = c.id AND k.user_in = $5 AND k.type = $3 AND k.post_in IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') <> ''
        JOIN mench.users o ON o.id = c.creator
      WHERE s.user_out = ANY($1::bigint[]) AND s.type = $3 AND s.post_in IS NULL AND s.post_out IS NULL ORDER BY (c.creator = $6) DESC, s.id, k.id DESC`, [spaces.map(w => w.id), a.pmsconnections, INCLUDE, all.map(x => x.id), a.aiapikey, me.id]);
    for (const r of rows) { if (out.has(N(r.app))) continue; const w = spaces.find(x => x.id === N(r.wid));
      out.set(N(r.app), { key: String(r.key), model: String(r.model || ''), conn: N(r.id), handle: r.handle, name: r.name || r.handle, app: N(r.app), id: N(r.id), shared: { owner: { id: N(r.creator), handle: r.oh }, workspace: { id: w.id, handle: w.handle, name: w.name } } }); }
    return out;
  }
  // the teams a member may share a connection with (those they open), each with whether this connection is shared with it
  async function shares(me, name) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(name), h = app.service ? await held(q, me, app.id) : null, p = await teams.now(), list = [...(await teams.of(me)).opens].map(id => p.byId.get(id)).filter(t => !t.archived);
    if (!h || !list.length) return { ok: true, connected: !!h, workspaces: [] };
    const on = new Set((await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND user_out = ANY($2::bigint[]) AND type = $3 AND creator = $4 AND post_in IS NULL AND post_out IS NULL`, [h.conn, list.map(t => t.id), INCLUDE, me.id])).map(r => N(r.user_out)));
    return { ok: true, connected: true, connection: { handle: h.handle, name: h.name }, workspaces: list.sort((a, b) => a.name.localeCompare(b.name)).map(t => ({ handle: t.handle, name: t.name, cover: t.cover, shared: on.has(t.id) })) };
  }
  // share a connection with a team, or stop: { app, workspace, on }
  async function share(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Refuse(Sx('SayAKeyIsSharedByItsMemberSignedInOnTheSite3wg9', "A key is shared by its member, signed in on the site"));
    const app = await appFor(body.app), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    const w = teams.find(await teams.now(), body.workspace), mine = w && (await teams.of(me)).opens.has(w.id);
    if (!mine) throw new Say(Sx('SayShareAKeyWithATeamYouAreIn', "Share a key with a team you are in"));
    const on = body.on !== false;
    return write(async run => {
      const has = await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND creator = $4 AND post_in IS NULL AND post_out IS NULL`, [h.conn, w.id, INCLUDE, me.id]);
      if (on && !has.length) await add(run, site, me.id, INCLUDE, { user_in: h.conn, user_out: N(w.id) });
      if (!on) for (const l of has) await add(run, site, me.id, VOID, { voids: N(l.id) });
      log('[ai] member ' + me.id + (on ? ' shares' : ' no longer shares') + ' their connection to @' + app.handle + ' with the team @' + w.handle);
      return { ok: true, on, workspace: w.handle };
    });
  }
  // Who an answer is billed to: the users its post names that are placed under one of the lists under @AIBilledTo (a
  // workspace, a listing, an owner), three at the most: [{ id, handle, name }]
  async function billedOf(postId) {
    const top = (await idsOf(q, [harness.BORN.billedTo]))[harness.BORN.billedTo]; if (!top) return [];
    return (await q(`SELECT u.id, u.handle, u.name, min(m.id) AS first FROM mench.links m JOIN mench.users u ON u.id = m.user_in
        JOIN mench.links pl ON pl.user_out = u.id AND pl.type = ANY($3) AND pl.post_in IS NULL AND pl.post_out IS NULL
        JOIN mench.links tl ON tl.user_out = pl.user_in AND tl.user_in = $2 AND tl.type = ANY($3) AND tl.post_in IS NULL AND tl.post_out IS NULL
      WHERE m.post_in = $1 AND m.user_out IS NULL AND m.post_out IS NULL GROUP BY 1, 2, 3 ORDER BY 4 LIMIT 3`, [postId, top, PLACED])).map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle }));
  }
  // the lines every post of an answer names its people with: who asked, and, when the key of a connection somebody else shared paid, whose key it is
  const peopleLines = (me, h, limited, m) => { const mark = limited ? m.mark(GRANT) : m.mark(AI_LINKS[0]), other = h && h.shared && h.shared.owner.id !== me.id ? h.shared.owner : null;
    return mark + me.handle + ' ' + (other ? ASKED_SHARED : ASKED) + (other ? '\n' + mark + other.handle + ' ' + PAID : ''); };
  const payerOf = (me, h) => (h && h.shared && h.shared.owner.id !== me.id ? h.shared.owner.id : me.id);

  // When each AI app last answered this member, from the answers on the ledger: app id → time. Kept a minute.
  const usedMemo = new Map();
  async function usedAt(me) {
    const had = usedMemo.get(me.id); if (had && Date.now() - had.at < 60000) return had.v;
    const all = await apps(), v = new Map();
    const rows = all.length ? await q(`WITH versions AS (SELECT lu.user_out AS id, lv.user_in AS app FROM mench.links lv JOIN mench.users x ON x.id = lv.user_out AND ${BORN('x')} LIKE '%versions'
          JOIN mench.links lu ON lu.user_in = x.id AND lu.type = $3 AND lu.post_in IS NULL AND lu.post_out IS NULL
          WHERE lv.user_in = ANY($4) AND lv.type = $3 AND lv.post_in IS NULL AND lv.post_out IS NULL)
      SELECT (SELECT app FROM versions WHERE id = a.creator LIMIT 1) AS app, max(c.time) AS at FROM mench.links k JOIN mench.posts a ON a.id = k.post_in JOIN mench.chains c ON c.id = a.id
      WHERE k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM versions) GROUP BY 1`, [me.id, ASKS, INCLUDE, all.map(a => a.id)]) : [];
    for (const r of rows) if (r.app) v.set(N(r.app), r.at);
    if (usedMemo.size > 5000) usedMemo.clear();
    usedMemo.set(me.id, { at: Date.now(), v });
    return v;
  }
  // What a member sees of an app: do they follow it, is it connected, with which model, and how the last answer went. Never the key.
  async function state(me, app) {
    const out = { ai: true, connectable: !!app.service, all: app.all || undefined, every: app.every || undefined, makes: app.makes || undefined, auto: app.auto || undefined, dflt: app.dflt || undefined, batch: app.batch || undefined, team: app.team || undefined, flow: app.flow || undefined, sandbox: app.sandbox || undefined, who: app.service ? app.service.who : '', where: app.service ? app.service.where : '', open: (app.service && app.service.open) || undefined, own: (app.service && app.service.own) || undefined, following: false, connected: false, model: '' };
    if (!me) return out;
    if (app.dflt) { const d = await features.defaultOf(me).catch(() => null); out.default = d ? { handle: d.handle, name: d.name, first: d.how === 'first' } : null; }      // Default AI: who it is for this member
    const rows = await follows(q, me, app.id);
    out.following = rows.length > 0;
    if (app.service) { const c = (await connections(q, me)).find(x => x.app === app.id); if (c) {
      const had = offers.get(me.id + ':' + app.id + ':' + c.key), can = had ? had.models : null, vs = await versions(app), v = can ? vs.find(x => has(can, x.model)) : vs[0];
      const used = (await usedAt(me)).get(app.id);
      out.connected = true; out.model = v ? v.model : c.model; out.version = v ? { handle: v.handle, name: v.name } : undefined;
      if (app.service.open) { const mine = vs.find(x => x.model === c.model); out.model = c.model; out.version = mine ? { handle: mine.handle, name: mine.name } : undefined; }      // the model they chose, a version once it has answered
      if (app.service.own) out.host = app.service.hostOf(c.key);                                 // where their own service is: its name, never its key
      // the connection as its member sees it: its user, since when, when the app last answered them. Never its key
      out.connection = { handle: c.handle, name: c.name, cover: c.cover, since: c.since, used: used || undefined };      // when the app last answered them: their one connection to it
    } }
    const l = last.get(me.id + ':' + app.id); if (l) out.last = l;
    if (l && !l.ok && l.trouble && out.connected) again(me, app, out.model).catch(() => {});
    return out;
  }
  // A connection that was refused for its credit, its key or too many requests: while its member's pages ask how it is, it
  // is tried again, at most once in ten minutes, and the refusal is cleared the moment it answers. A key refusal is tried
  // with the key's list of models, which costs nothing. A credit or busy refusal needs a real question, since a list of
  // models arrives without credit: one short question on the member's own key, a few tokens, asked only while the refusal
  // stands. What comes back as another refusal replaces the words shown, so they always say what is wrong now.
  // (what it took is written down like any use of their key: at the app, since no note asked. A model tried for the first time has no
  // price on the ledger yet, so it is counted at the dearest of its maker's until it has one)
  const tryIt = async (site, me, app, key, model) => { const s = skill.both('TryWhetherAModelAnswers', {}), got = await app.service.ask(key, model, s.system, [{ text: s.text }], { most: SMALL });
    if (got && got.used) try { const f = await fields(), all = await versions(app), own = all.find(v => v.model === model), costs = (await Promise.all((own ? [own] : all).map(v => costNow(f, v.id, got.used)))).filter(c => c !== null);
      await failedAt(site || home(), me, 0, app.id, model, 'trial', { used: got.used, cost: costs.length ? Math.max(...costs) : null }); } catch (e) { log('[ai] what trying a model of @' + app.handle + ' took was not noted: ' + String(e && e.message).slice(0, 120)); }
    return got; };
  async function again(me, app, model) {
    const k = me.id + ':' + app.id, l = last.get(k);
    if (!l || l.ok || !l.trouble || !app.service || (l.tried && Date.now() - l.tried < 600000)) return;
    l.tried = Date.now();
    const h = await held(q, me, app.id);
    if (!h || !h.key) return;
    let r = null;
    try { r = l.trouble === 'key' && app.service.models ? await app.service.models(h.key) : await tryIt(null, me, app, h.key, model || h.model); } catch (e) { r = null; }
    if (last.get(k) !== l) return;                            // an answer came in meanwhile: it says how the key is
    if (r && !r.error && (r.models || String(r.text || '').trim())) { last.set(k, { ok: true, at: Date.now(), again: true }); log('[ai] @' + app.handle + ' answers member ' + me.id + ' again: its ' + l.trouble + ' refusal is cleared'); return; }
    if (r && r.error) { l.error = r.error; if (r.trouble) l.trouble = r.trouble; else delete l.trouble; }
  }
  async function stateOf(me, userId) { const app = (await apps()).find(a => a.id === N(userId)); return app ? state(me, app) : null; }
  const appFor = async name => { const h = String(name || '').replace(/^@/, '').toLowerCase(); const app = (await apps()).find(a => a.handle.toLowerCase() === h); if (!app) throw new Say(Sx('SayThatIsNotOneOfTheAIModels3n4r', "That is not one of the AI models")); return app; };

  async function write(work) {
    return together(pool, work);
  }
  const nameOk = v => String(v || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const coverOf = app => app.cover && !/^https?:/i.test(app.cover) ? app.cover : 'far fa-robot';
  const about = app => 'A ' + app.name + ' key connected to Mench by its member, who named it. Their notes that reference @' + app.handle + ' are answered with it. Its key is a private value.';
  // the model it answers with: the value of its link under its app, written again when it changes
  async function modelLink(run, site, by, appId, connId, model) {
    for (const r of await live(run, appId, connId)) await add(run, site, by, VOID, { voids: N(r.id) });
    await add(run, site, by, INCLUDE, { user_in: appId, user_out: connId, value: model });
  }
  // the user of a connection, with its places: under Connections, its app and its site, and its key under @AIAPIKey
  async function makeConnection(run, site, by, a, app, name, key, model) {
    const handle = await freeHandle(run, name);
    const id = await add(run, site, by, USER, { value: '@' + handle + '\n' + coverOf(app) + '\n' + name + '\n' + about(app) });
    await add(run, site, by, INCLUDE, { user_in: a.pmsconnections, user_out: id });
    await add(run, site, by, INCLUDE, { user_in: app.id, user_out: id, value: model });
    await add(run, site, by, INCLUDE, { user_in: N(site.id), user_out: id });      // under the site it was made on, as every connection is
    await add(run, site, by, INCLUDE, { user_in: a.aiapikey, user_out: id, value: key });
    return { id, handle };
  }

  // Connect: the member names a connection and gives its key; the key is tried with the service, and only when it is
  // accepted is the connection made, a user of its own. body.conn: the handle of the member's connection to this app, to
  // give it a new key instead. One connection to each AI app: a second is refused until the first is removed.
  async function connect(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app);
    if (!app.service) throw new Say(Sx('SayCannotBeConnectedYet2t1g', "@{} cannot be connected yet", app.handle));
    const a = await at();
    if (!a.pmsconnections || !a.aiapikey) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    const typed = String(body.key || '').trim();
    if (typed.length < 12 || typed.length > 400 || /\s/.test(typed)) throw new Say(Sx('SayThatDoesNotLookLikeAnAPIKey0i93', "That does not look like an API key"));
    // a service of the member's own: its address is kept with its key, as one private value. A new key alone keeps the address it had
    const before = app.service.own ? (await connections(q, me)).find(x => x.app === app.id) : null, was = before && before.key.includes(' ') ? before.key.slice(0, before.key.indexOf(' ')) : '';
    const address = app.service.own ? outbound.endpoint(body.address) || (String(body.address || '').trim() ? null : outbound.endpoint(was)) : null;
    if (app.service.own && !address) throw new Say(Sx('SayGiveTheAddressOfYourServiceHttpsAndItsNameSu6qvd', "Give the address of your service: https and its name, such as https://api.example.com/v1. An address inside a private network is not asked"));
    const key = address ? address + ' ' + typed : typed;
    const had = (await connections(q, me)).find(x => x.app === app.id), conn = String(body.conn || '').replace(/^@/, '').toLowerCase();
    if (had && conn !== had.handle.toLowerCase()) throw new Say(Sx('SayYouHaveAConnectionToAlreadyGiveItANewKeyTher4to7', "You have a connection to @{} already, @{}: give it a new key there, or remove it first", app.handle, had.handle));
    if (!had && conn) throw new Say(Sx('SayThatConnectionIsNotThereAnyMore', "That connection is not there any more"));
    const name = nameOk(body.name);
    if (!had && name.length < 2) throw new Say(Sx('SayGiveTheConnectionANameSuchAsWork3fsb', "Give the connection a name, such as \"{} Work\"", app.name));
    if (!tries(me.id, 12)) throw new Say(Sx('SayThatIsALotOfKeysInOneHourTryAgainALittleLate4lsj', "That is a lot of keys in one hour. Try again a little later"));
    const got = await app.service.models(key);
    if (got.error) throw new Say(got.error);
    if (!got.models.length) throw new Say(Sx('SayAcceptedTheKeyButOffersItNoModelThatAnswersI11c5', "{} accepted the key but offers it no model that answers in text", app.service.who));
    offers.set(me.id + ':' + app.id + ':' + key, { at: Date.now(), key, models: got.models });
    const top = (await versions(app)).find(v => has(got.models, v.model));                 // what the app alone answers with: its latest version this key can use
    const model = got.models.includes(String(body.model || '')) ? String(body.model) : app.service.open ? (had && got.models.includes(had.model) ? had.model : got.first) : top ? top.model : got.first;
    const firstEver = !had && !(await connections(q, me)).length;      // their first AI app: they are told what it can do by itself, none of which is on until they turn it on (apps/3895805.js)
    const made = await write(async run => {
      if (!had) return makeConnection(run, site, me.id, a, app, name, key, model);
      // a new key for the same connection: the old key's link is voided, nothing is edited
      for (const r of await live(run, a.aiapikey, had.id)) await add(run, site, me.id, VOID, { voids: N(r.id) });
      await add(run, site, me.id, INCLUDE, { user_in: a.aiapikey, user_out: had.id, value: key });
      if (model !== had.model) await modelLink(run, site, me.id, app.id, had.id, model);
      return { id: had.id, handle: had.handle };
    });
    last.delete(me.id + ':' + app.id); usedMemo.delete(me.id);
    log('[ai] member ' + me.id + (had ? ' gave @' + made.handle + ' a new key' : ' connected @' + app.handle + ' as @' + made.handle + ' (user ' + made.id + ')') + ' (' + model + ')');
    return { ok: true, app: app.handle, connected: true, connection: made.handle, model, open: app.service.open || undefined, models: got.models.filter(m => !GENERIC(m)).slice(0, 60),
      features: firstEver ? await features.offered().catch(() => []) : undefined,
      // every new connection says who the member's default AI is, so they can switch to this one
      default: had ? undefined : await defaultSays(me, app) };
  }
  // The models the member's key can use, for choosing another.
  async function models(me, name) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(name), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say(Sx('SayIsNotConnected3uws', "@{} is not connected", app.handle));
    const got = await app.service.models(h.key);
    if (got.error) throw new Say(got.error);
    offers.set(me.id + ':' + app.id + ':' + h.key, { at: Date.now(), key: h.key, models: got.models });
    const vs = (await versions(app)).map(v => ({ handle: v.handle, name: v.name, cover: v.cover, model: v.model, can: has(got.models, v.model) })), top = vs.find(v => v.can);
    if (app.service.open) { const mine = vs.find(v => v.model === h.model); return { ok: true, app: app.handle, connection: h.handle, open: true, model: h.model, latest: mine ? mine.handle : undefined, versions: vs, models: got.models.slice(0, 1500) }; }
    return { ok: true, app: app.handle, connection: h.handle, model: top ? top.model : h.model, latest: top ? top.handle : undefined, versions: vs, models: got.models.filter(m => !GENERIC(m)).slice(0, 60) };
  }
  async function setModel(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say(Sx('SayIsNotConnected3uws', "@{} is not connected", app.handle));
    const got = await app.service.models(h.key);
    if (got.error) throw new Say(got.error);
    const model = String(body.model || '');
    if (!got.models.includes(model)) throw new Say(Sx('SayDoesNotOfferThatModelToYourKey4r9y', "{} does not offer that model to your key", app.service.who));
    if (model !== h.model) await write(run => modelLink(run, site, me.id, app.id, h.conn, model));
    return { ok: true, app: app.handle, connected: true, connection: h.handle, model };
  }
  // Remove the connection: its places on the lists and its key are voided, as for every connection. The user stays, with
  // what it was; the member's follow of the app is not touched.
  async function disconnect(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app), a = await at(), h = await held(q, me, app.id);
    if (!h) return { ok: true, app: app.handle, connected: false };
    await write(async run => { for (const from of [a.pmsconnections, app.id, a.aiapikey]) for (const r of await live(run, from, h.conn)) await add(run, site, me.id, VOID, { voids: N(r.id) }); });
    last.delete(me.id + ':' + app.id); usedMemo.delete(me.id);
    log('[ai] member ' + me.id + ' removed their connection to @' + app.handle + ', @' + h.handle);
    return { ok: true, app: app.handle, connected: false, connection: h.handle };
  }


  // The same model, whoever serves it: its id without the maker's name in front or a route's ending, dots and dashes
  // read alike ("meta/muse-ember-1.1:free" and "muse-ember-1.1" are one model).
  const plainId = id => String(id).toLowerCase().replace(/^.*\//, '').replace(/:.*$/, '').replace(/[._]/g, '-');
  // Of these versions ([{ id, handle, model }]), the one that is this model
  const twinAmong = (list, model) => { const k = plainId(model); return (k && list.find(v => v.model && plainId(v.model) === k)) || null; };
  // For a service that is a route to other makers' models (`open`): the user its maker's own app lists for this model
  async function twinOf(app, model) {
    if (!app || !app.service || !app.service.open) return null;
    const theirs = [];
    for (const a of (await apps()).filter(x => x.service && !x.service.open && x.id !== app.id)) theirs.push(...await versions(a));
    const t = twinAmong(theirs, model);
    return t ? { id: t.id, handle: t.handle, name: t.name } : null;
  }
  /* One model, several services: "The same model can be offered from different providers. In that case, we should have the
     single user for the model ... and have the same model followed by different providers", and "Since OpenRouter offers
     many different models, you can make it follow those models that it offers ... If OpenRouter has a specific
     identification for that model, when you create the following link between OpenRouter and that model, you can store
     that unique data in the link message value (so that you can later use that as needed)."
     So a service that is a route to other makers' models follows each maker's model it answers with:
       Follow   user_in = the model's user, user_out = the route (@OpenRouter), value = the id the route knows the model by
     ("meta/muse-ember-1.1:free"; where it knows it by more than one, each on a line of its own). Written by the route,
     once, the first time the model answers through it. The model's maker is the app whose list of versions holds it. */
  async function routeFollows(site, app, userId, model) {
    const id = String(model || '').trim().slice(0, 200);
    if (!app || !app.service || !app.service.open || !userId || !id) return 0;
    const idsOn = l => String(l.value || '').split('\n').map(x => x.trim()).filter(Boolean);
    const live = run => run(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC`, [FOLLOW, userId, app.id]);
    if ((await live(q)).some(l => idsOn(l).includes(id))) return 0;                       // it follows the model under this id already
    return write(async run => {
      const had = await live(run);
      if (had.some(l => idsOn(l).includes(id))) return 0;
      const ids = [...new Set([...had.flatMap(idsOn), id])].slice(0, 12);
      for (const l of had.slice(1)) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, app.id, VOID, l.id]);      // one follow between the two, never several
      const [{ n }] = had.length ? [{ n: null }] : await run(`SELECT coalesce(max(num), 0) + 1 AS n FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [userId, [FOLLOW, INCLUDE]]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [site.id, app.id, FOLLOW, userId, app.id, n, ids.join('\n'), had.length ? had[0].id : null]);
      log('[ai] @' + app.handle + ' follows user ' + userId + ' as ' + ids.join(', '));
      return 1;
    });
  }
  // The routes that follow each of these models: a model's user id → [{ handle, name, who, ids }], in the order they began to
  async function offeredBy(userIds) {
    const routes = (await apps()).filter(a => a.service && a.service.open), out = new Map();
    if (!routes.length || !userIds.length) return out;
    for (const l of await q(`SELECT user_in, user_out, value FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [FOLLOW, userIds, routes.map(a => a.id)])) {
      const a = routes.find(x => x.id === N(l.user_out)), list = out.get(N(l.user_in)) || [];
      if (!list.some(x => x.handle === a.handle)) list.push({ handle: a.handle, name: a.name, who: a.service.who || a.name, ids: String(l.value || '').split('\n').map(x => x.trim()).filter(Boolean) });
      out.set(N(l.user_in), list);
    }
    return out;
  }
  // The models a route made a user for that their maker's own app lists too: two users, one model. The route's own user is
  // taken off the route's list, as `me`, and the route follows the maker's user instead, under the id it knew the model by.
  // The user taken off stays on the ledger with the answers it wrote; nothing lists it any more. Returns what was done.
  // A model wears the icon of its AI app. The app's own picture or icon where it has one; else that of the company the app
  // is placed under (a user under one of the kinds @OrganizationType lists); else the robot every model had.
  const PLAIN = new Set(['', 'far fa-robot', 'far fa-circle', 'far fa-at', 'far fa-image', 'far fa-film']);      // what a model was given when nobody chose: the robot, a circle, the earlier platform's @, a picture, a film
  async function iconOf(app, run = q) {
    const own = String(app.cover || '').trim();
    if (own && !PLAIN.has(own)) return own;
    const [firm] = await run(`SELECT p.cover FROM mench.links l JOIN mench.users p ON p.id = l.user_in
      WHERE l.user_out = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND coalesce(p.cover, '') <> ''
        AND EXISTS (SELECT 1 FROM mench.links k JOIN mench.links t ON t.user_out = k.user_in AND t.type = $2 AND t.post_in IS NULL AND t.post_out IS NULL JOIN mench.users o ON o.id = t.user_in
          WHERE k.user_out = p.id AND k.type = $2 AND k.post_in IS NULL AND k.post_out IS NULL AND ${BORN('o')} = 'organizationtype')
      ORDER BY l.id LIMIT 1`, [app.id, INCLUDE]);
    const theirs = firm ? String(firm.cover || '').trim() : '';
    return theirs && !PLAIN.has(theirs) ? theirs : 'far fa-robot';
  }
  // The models already on the ledger, set right: every user on an app's lists (its versions, its picture models, its video
  // models) whose icon is a plain one, or one its app wore before, is written again with the app's icon, as `me`. An icon
  // a person chose for one model is neither: it stays. So the icon follows its app when the app's changes, and nothing is
  // written when all is as it should be. A maker's lists are read before a route's, and a user is written once.
  // -> [{ app, handle, from, to }]
  async function icons(site, me) {
    const all = await apps(), out = [], seen = new Set();
    for (const app of [...all.filter(a => !(a.service && a.service.open)), ...all.filter(a => a.service && a.service.open)]) {
      const to = await iconOf(app); if (PLAIN.has(to)) continue;                       // the app has no icon of its own to hand on
      const was = new Set((await q(`SELECT value FROM mench.chains WHERE type = $2 AND (id = $1 OR user_in = $1) AND user_out IS NULL AND post_in IS NULL AND post_out IS NULL`, [app.id, USER]))
        .map(c => String(String(c.value || '').split('\n')[1] || '').trim()));          // every icon the app has worn
      const rows = await q(`SELECT DISTINCT u.id, u.handle FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out
          JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $2 AND lu.post_in IS NULL AND lu.post_out IS NULL JOIN mench.users u ON u.id = lu.user_out
        WHERE lv.user_in = $1 AND lv.type = $2 AND lv.post_in IS NULL AND lv.post_out IS NULL AND (${BORN('v')} LIKE '%versions' OR ${BORN('v')} LIKE '%imagemodels' OR ${BORN('v')} LIKE '%videomodels') ORDER BY u.id`, [app.id, INCLUDE]);
      const todo = rows.filter(r => !seen.has(N(r.id)) && seen.add(N(r.id)));
      if (!todo.length) continue;
      const made = await write(async run => {
        const done = [];
        for (const r of todo) {
          const [u] = await run(`SELECT id, version, handle, name, cover, bio FROM mench.users WHERE id = $1`, [r.id]); if (!u) continue;
          const from = String(u.cover || '').trim();
          if (from === to || !(PLAIN.has(from) || was.has(from))) continue;
          await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [site.id, me.id, USER, u.id, u.version, '@' + u.handle + '\n' + to + '\n' + (u.name || '') + '\n' + (u.bio || '')]);
          done.push({ app: app.handle, handle: u.handle, from, to });
        }
        return done;
      });
      out.push(...made);
    }
    if (out.length) log('[ai] ' + out.length + ' models wear the icon of their AI app, written as member ' + me.id + ': ' + [...new Set(out.map(x => x.app))].map(a => '@' + a + ' ' + out.filter(x => x.app === a).length).join(', '));
    return out;
  }
  // The models among these users: each listed under an AI app's list of versions (@ClaudeOpus55 under Claude's). A post, a
  // loop among them, that references one is answered as that model (answers, below), so a loop says it asks it
  async function modelsAmong(ids) {
    const want = [...new Set((ids || []).map(N).filter(Boolean))];
    if (!want.length) return [];
    return q(`SELECT DISTINCT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links lu JOIN mench.users u ON u.id = lu.user_out JOIN mench.users v ON v.id = lu.user_in
      WHERE lu.type = $2 AND lu.user_out = ANY($1::bigint[]) AND ${BORN('v')} LIKE '%versions' AND lu.post_in IS NULL AND lu.post_out IS NULL`, [want, INCLUDE]);
  }
  // What a draft brings with it: the notes it leads to, the conversation it replies in, and every photo and video the three of them show (`d`: sendpreview.js, refsOf)
  async function broughtBy(me, d) {
    const them = await readers.everyone({ by: me.id, limits: d.limits, work: d.work, about: d.users }), tree = d.leads.length ? await treeOf(me, { id: 0, leads: d.leads }, them) : { text: '', files: [], ids: [], posts: 0, levels: 0 };
    const shown = d.users.length ? await filesAmong(d.users).catch(() => new Map()) : new Map(), files = [...[...shown.values()].slice(0, 12), ...tree.files];
    const over = d.replies.length ? await talk.read(me, d.replies[0], { from: true, them, also: d.replies.slice(1) }) : { notes: [], ids: [], depth: 0, passed: 0 };
    files.unshift(...over.notes.flatMap(n => n.files).filter(f => !files.some(x => x.handle === f.handle)));
    return { them, tree, over, files };
  }
  // How many photos and videos an AI would be shown with a draft: null where the draft asks none. It asks one by what it references
  // (an AI, a model, a command, an agent of its writer's), or as a reply to what one of them wrote
  async function showsOf(me, d) {
    const all = await apps(), ids = d.users.map(N), wrote = d.replies.length ? (await q(`SELECT DISTINCT creator FROM mench.posts WHERE id = ANY($1::bigint[])`, [d.replies])).map(r => N(r.creator)) : [];
    const asks = [...ids, ...wrote].some(id => id === ALL || all.some(a => a.id === id)) || (await modelsAmong(ids)).length > 0 || (await agents.usable(me).catch(() => [])).some(a => ids.includes(a.id)) || (wrote.length > 0 && (await writersOf(wrote, all)).length > 0);
    return asks ? (await broughtBy(me, d)).files.length : null;
  }
  // What a model is called on the ledger: by this app's own list, or by its maker's where this app is a route to it
  const titleOf = async (app, model) => { const v = [...await versions(app).catch(() => []), ...await mediaOf(app, 'image').catch(() => []), ...await mediaOf(app, 'video').catch(() => [])].find(x => x.model === model) || await twinOf(app, model).catch(() => null); return (v && v.name) || model; };
  // The user that stands for one exact model: found by its name in the app's list of versions, or by its handle, or
  // written under that list the first time that model answers (the list itself is written under the app when the
  // ledger has none).
  // `key`: the member's key, for a service that lists its models' names and prices itself (@OpenRouter): a version is then
  // written under the name its service gives it, with its model id on the link that lists it and its prices under
  // @InputPrice, @OutputPrice, @CachedInputPrice and @CacheWritePrice, read from that list, which costs no tokens.
  async function modelUser(site, app, model, key = '') {
    if (GENERIC(model)) { const top = (await versions(app))[0]; return top ? { id: top.id, handle: top.handle } : { id: N(app.id), handle: app.handle }; }      // a shortcut is never written as a model: Mench's own first version stands for it
    const tidy = model.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(''), named = [app.handle, app.name.replace(/[^A-Za-z0-9]/g, '')].some(n => n && tidy.toLowerCase().startsWith(n.toLowerCase())),
      handle = ((named ? '' : app.handle) + tidy).slice(0, 55);      // "claude-opus-4" is @ClaudeOpus4; a model whose name does not say whose it is gets the app's handle in front
    // the app's list of versions: the user under the app that was born with a handle ending in "Versions", whatever it is called now
    const listHandle = app.handle + 'Versions';
    const [found] = await q(`SELECT v.id FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out WHERE lv.user_in = $1 AND lv.type = $2 AND lv.post_in IS NULL AND lv.post_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lv.id LIMIT 1`, [app.id, INCLUDE]);
    const listId = found ? N(found.id) : 0;
    // One model, one user: a model its maker lists is that user, by whatever service it was reached. Asked through a
    // route (@OpenRouter's "meta/muse-ember-1.1:free"), it answers as @MuseEmber11, and no second user is written for
    // it.
    const twin = await twinOf(app, model);
    if (twin) { await routeFollows(site, app, twin.id, model).catch(e => log('[ai] @' + app.handle + ' could not follow @' + twin.handle + ': ' + e.message)); return twin; }      // and the route follows it, under its own id for it
    return write(async run => {
      const [known] = await run(`SELECT u.id, u.handle FROM mench.users u JOIN mench.links l ON l.user_out = u.id AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL
        JOIN mench.users v ON v.id = l.user_in WHERE l.user_in = $1 AND lower(coalesce(nullif(l.value, ''), u.name)) = lower($2) ORDER BY u.id LIMIT 1`, [listId, model, INCLUDE]);
      if (known) return { id: N(known.id), handle: known.handle };
      const [have] = await run(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [handle]);
      if (have) return { id: N(have.id), handle: have.handle };
      let [list] = listId ? [{ id: listId }] : [];
      if (!list) {
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, app.id, USER, '@' + listHandle + '\nfar fa-at\n' + app.name + ' Versions\nEach model of ' + app.name + ' that has answered on Mench, as a source of its own.']);
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, app.id, INCLUDE, app.id, id]);
        list = { id };
      }
      let listed = null;
      if (key && app.service && app.service.listing) { try { listed = await app.service.listing(key, model); } catch (e) { listed = null; } }
      const name = (listed && listed.name) || model.slice(0, 120);
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, app.id, USER, '@' + handle + '\n' + (app.cover || 'far fa-robot') + '\n' + name + '\nThe model ' + model.slice(0, 120) + ' of ' + app.name + '. It answers notes that reference @' + app.handle + ' or this source, with the key of the member who asks.']);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, app.id, INCLUDE, list.id, id, listed && listed.name ? model : null]);
      let priced = 0;
      if (listed) {
        const f = await fields();
        for (const [to, v] of [[f.inPrice, listed.input], [f.outPrice, listed.output], [f.cachedPrice, listed.cached], [f.writePrice, listed.wrote]]) {
          if (!to || v === null || v === undefined || (listed.input === null || listed.output === null)) continue;      // a model with no price for its tokens is left unpriced
          await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, app.id, INCLUDE, to.id, id, amount(v)]); priced++;
        }
      }
      log('[ai] wrote @' + handle + ' under @' + listHandle + (priced ? ' with ' + priced + ' prices from the list of ' + app.service.who : ''));
      return { id: N(id), handle };
    });
  }

  /* ---------- New Models ----------
     "We need to update the new models from all the AI companies on a daily basis: every day check the new model releases
     and use my AI tokens to add any new model that may have become available." Each AI app the member has connected is
     asked, with the member's own key, which models that key can use: the list each service keeps (it costs no tokens). A
     model the app's lists on the ledger do not hold yet is written as a user of its own under the list it belongs on (its
     versions, or its picture or video models), by the member, so it can be referenced at once.
       new          newer than the newest model the ledger already lists for that app: by when the service says it came out,
                    or, where it says nothing of that (Google), by the number in its name, from the half step below the
                    newest up. A dated snapshot of a model, a "-latest" name and a preview of a model also offered plainly
                    are left out. More than twelve at once for one list is taken for a fault, and none of them is written
       asked first  a new model that would answer posts is asked one short question with the member's key before it is
                    written, so one that cannot write (a voice model, speech to text, one the key may list but not use) is
                    left out and said; one that did not answer is not asked again for a week
       where        a list of versions is newest first, and referencing the app asks the first version on it the key can use,
                    so the first place is kept unless a new model is the next version of the same model: its name without
                    its numbers the same ("gemini-#-carbon"), its number higher, and not a small one. Every other new
                    version goes below the first, before the first one with a lower number (a small one after those with the
                    same number). Muse Ember, Meta's smallest model, was put first for @Muse by the first run, which went by
                    dates alone. A picture or video model goes last on its list
       its price    none: answers by it are costed once a price is set under @InputPrice and @OutputPrice (or @ImagePrice) */
  const snapOf = id => String(id).toLowerCase().replace(/[-_](\d{4}-\d{2}-\d{2}|\d{8}|\d{6}|\d{4}|\d{3}|\d{2}-\d{2})$/, '');
  const canon = id => BANANA[snapOf(id).replace(/-(preview|exp|experimental)$/, '')] || String(id);      // an id read as the line it belongs to
  const genOf = id => { const m = /(\d+(?:\.\d+)?)/.exec(canon(id).replace(/^[a-z]+-/i, '')); return m ? N(m[1]) : 0; };
  // a model's version as numbers ("gpt-6.2-astra" 6.2, "claude-opus-5-5" 5.5), its line as its name without them ("gpt-#-astra")
  const verOf = id => (snapOf(canon(id)).match(/\d+/g) || []).map(Number);
  const cmpVer = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  const lineOf = id => snapOf(canon(id)).replace(/\d+(?:[._-]\d+)*/g, '#');
  const isSmall = id => means('small', String(id).replace(/nano-banana/i, 'banana'));      // Nano Banana is a name, not a size
  const succeeds = (id, first) => !!first && lineOf(id) === lineOf(first) && cmpVer(verOf(id), verOf(first)) > 0 && !isSmall(id);
  // The order of a list of versions with new ones placed in it (each { model }): the first keeps its place unless a new one
  // succeeds it; any other goes below the first, before the first version with a lower number, a small one after its equals
  function arrange(rows, made) {
    const out = rows.slice(), fresh = made.slice().sort((a, b) => cmpVer(verOf(b.model), verOf(a.model)) || (isSmall(a.model) - isSmall(b.model)) || (N(b.created) - N(a.created)));
    for (const x of fresh) {
      if (!out.length || succeeds(x.model, out[0].model)) { out.unshift(x); continue; }
      let at = out.length;
      for (let i = 1; i < out.length; i++) { const d = cmpVer(verOf(x.model), verOf(out[i].model)); if (d > 0 || (d === 0 && !isSmall(x.model))) { at = i; break; } }
      out.splice(at, 0, x);
    }
    return out;
  }
  function newOnes(offered, listed) {
    const known = new Set(listed.flatMap(m => [String(m).toLowerCase(), snapOf(m), canon(m).toLowerCase()])), plain = new Set(offered.map(m => String(m.id).toLowerCase()));
    const onLedger = m => known.has(String(m.id).toLowerCase()) || known.has(snapOf(m.id));
    const fresh = offered.filter(m => {
      const id = String(m.id).toLowerCase(), base = snapOf(id), preview = id.replace(/-(preview|exp|experimental)(-.*)?$/, '');
      if (onLedger(m) || OFF(id)) return false;                                     // a shortcut, not a model
      if (base !== id && plain.has(base)) return false;                                 // a snapshot of a model offered under its own name
      if (preview !== id && (plain.has(preview) || known.has(preview))) return false;   // a preview of one offered or listed plainly
      return true;
    });
    if (offered.some(m => m.created > 0)) {
      const newest = Math.max(0, ...offered.filter(onLedger).map(m => m.created || 0));
      return fresh.filter(m => m.created > 0 && (newest ? m.created > newest : Date.now() / 1000 - m.created < 30 * 86400));
    }
    const top = Math.max(0, ...listed.map(genOf));
    return top ? fresh.filter(m => genOf(m.id) >= top - 0.5) : [];
  }
  // a model's name: the service's own where it gives one, else read from its id ("gpt-6.3-sol" is GPT-6.3 Sol, "claude-opus-5-5" is Claude Opus 5.5)
  function nameOf(m) {
    if (m.name && m.name.trim()) return m.name.replace(/\s+/g, ' ').trim().slice(0, 80);
    const out = [];
    for (const p of String(m.id).split(/[-_]/).filter(Boolean)) {
      if (/^\d+(\.\d+)?$/.test(p) && out.length && /^\d+(\.\d+)?$/.test(out[out.length - 1]) && !/\./.test(out[out.length - 1])) { out[out.length - 1] += '.' + p; continue; }
      out.push(p);
    }
    const words = out.map(w => /^gpt$/i.test(w) ? 'GPT' : /^\d/.test(w) || /^o\d/.test(w) ? w : w[0].toUpperCase() + w.slice(1));
    return (words[0] === 'GPT' && /^\d/.test(words[1] || '') ? ['GPT-' + words[1], ...words.slice(2)] : words).join(' ').slice(0, 80);
  }
  // the list an app keeps its versions, picture models or video models on: the user under it born with that ending
  async function listOf(app, kind) {
    const [l] = await q(`SELECT v.id, v.handle FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out WHERE lv.user_in = $1 AND lv.type = $2 AND lv.post_in IS NULL AND lv.post_out IS NULL AND ${BORN('v')} LIKE $3 ORDER BY lv.id LIMIT 1`,
      [app.id, INCLUDE, kind === 'chat' ? '%versions' : kind === 'image' ? '%imagemodels' : '%videomodels']);
    return l ? { id: N(l.id), handle: l.handle } : null;
  }
  // Written under the ledger's writer lock, as the member: a list of versions (or of picture or video models) in its new order.
  // fresh: new models ({ id, created, name }), each written as a user under it; again: handles of versions on it to place once
  // more as a new one is placed; and a version whose model does not write (see SPOKEN) is taken off a list of versions.
  // { made: [{ handle, name, model, kind, place, list, first, lead }], gone: [{ handle, model }], moved: [{ handle, model, place }] }
  async function settle(site, me, app, kind, list, { fresh = [], again = [] } = {}) {
    const imgPrice = kind === 'image' && fresh.some(m => EACH[snapOf(m.id)]) ? (await fields()).imgPrice : null;
    const routeApps = kind === 'chat' && fresh.length ? (await apps()).filter(a => a.service && a.service.open && a.id !== app.id).map(a => a.id) : [];      // the services that are routes to other makers' models
    const routePrices = routeApps.length ? (f => [f.inPrice, f.outPrice, f.cachedPrice, f.writePrice].filter(Boolean).map(x => N(x.id)))(await fields()) : [];
    return write(async run => {
      const rows = (await run(`SELECT l.id, l.user_out, l.num, l.value, u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [list.id, INCLUDE]))
        .map(r => ({ ...r, model: String(r.value || r.name || '') }));
      const mute = kind === 'chat' && app.service && typeof app.service.mute === 'function' ? app.service.mute : () => false;
      const gone = rows.filter(r => r.model && mute(r.model)), stay = rows.filter(r => !gone.includes(r));
      const twice = new Set(again.map(h => String(h).toLowerCase())), moved = stay.filter(r => twice.has(String(r.handle).toLowerCase())), kept = stay.filter(r => !moved.includes(r));
      const held = new Set(rows.flatMap(r => [r.model.toLowerCase(), snapOf(r.model)]));
      const todo = fresh.filter(m => !held.has(String(m.id).toLowerCase()) && !held.has(snapOf(m.id)));      // looked at again under the lock: another run may have written it meanwhile
      const maker = (app.service && app.service.who) || app.name, made = [], dup = [], icon = await iconOf(app, run);      // a model wears the icon of its app
      // One model, one user. A model that is on this list already under another id but the same name is not written
      // again. One that a route made a user for the first time it answered there (@OpenRouter) is not written again
      // either: that user is taken up as this maker's version, with its id, its handle and its posts, listed here
      // under the maker's own model id, and taken off the route's list.
      const routes = kind === 'chat' && routeApps.length ? (await run(`SELECT u.id, u.handle, u.name, u.version, lu.id AS link, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out
          JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $2 AND lu.post_in IS NULL AND lu.post_out IS NULL JOIN mench.users u ON u.id = lu.user_out
        WHERE lv.user_in = ANY($1::bigint[]) AND lv.type = $2 AND lv.post_in IS NULL AND lv.post_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lu.id`, [routeApps, INCLUDE])).map(r => ({ ...r, id: N(r.id) })) : [];
      for (const m of todo) {
        const name = nameOf(m), base = (name.replace(/[^A-Za-z0-9]/g, '') || 'Model').slice(0, 50);
        const named = rows.concat(made).find(r => String(r.name || '').trim().toLowerCase() === name.toLowerCase());
        if (named) { dup.push({ model: String(m.id), handle: named.handle, why: 'name' }); continue; }
        const twin = twinAmong(routes.filter(r => !made.some(x => x.id === r.id) && !rows.some(x => N(x.user_out) === r.id)), m.id);
        if (twin) {
          const cover = icon, bio = name + ', made by ' + maker + ' (' + m.id + '). Reference @' + twin.handle + ' in a note and this version answers it, with your own key for @' + app.handle + '.';
          await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [site.id, me.id, USER, twin.id, twin.version, '@' + twin.handle + '\n' + cover + '\n' + name + '\n' + bio]);
          await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, twin.link]);
          // the prices the route listed were the route's own (nothing, for a free one): the maker's version is priced as any new model is
          if (routePrices.length) for (const l of await run(`SELECT id FROM mench.links WHERE user_in = ANY($1::bigint[]) AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL`, [routePrices, twin.id, INCLUDE]))
            await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]);
          made.push({ id: twin.id, handle: twin.handle, name, model: String(m.id), created: m.created || 0, was: String(twin.model) });
          dup.push({ model: String(m.id), handle: twin.handle, why: 'route', was: String(twin.model) });
          continue;
        }
        let handle = base;
        for (let i = 2; (await run(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1)`, [handle])).length; i++) handle = base + (i === 2 ? 'Model' : i - 1);
        const cover = !PLAIN.has(icon) ? icon : kind === 'chat' ? 'far fa-robot' : kind === 'image' ? 'far fa-image' : 'far fa-film';
        const bio = kind === 'chat' ? name + ', made by ' + maker + ' (' + m.id + '). Reference @' + handle + ' in a note and this version answers it, with your own key for @' + app.handle + '.'
          : name + ', made by ' + maker + ' (' + m.id + '). It makes the ' + (kind === 'image' ? 'pictures' : 'video') + ' in the answers of @' + app.handle + ', with your own key.';
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, USER, '@' + handle + '\n' + cover + '\n' + name + '\n' + bio]);
        made.push({ id: N(id), handle, name, model: String(m.id), created: m.created || 0 });
        const each = kind === 'image' && imgPrice ? EACH[snapOf(m.id)] : '';
        if (each) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, INCLUDE, imgPrice.id, N(id), each]);
      }
      if (!made.length && !gone.length && !moved.length) return { made: [], gone: [], moved: [], twice: dup };
      for (const r of gone) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, r.id]);
      const order = arrange(kept, [...moved, ...made]);      // a picture or video model is placed as a version is: the next one of the model that is first takes its place
      for (const [i, x] of order.entries()) {
        const place = i + 1;
        x.place = place;
        if (x.user_out === undefined) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, INCLUDE, list.id, x.id, place, x.model]);
        else if (N(x.num) !== place) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [site.id, me.id, INCLUDE, list.id, x.user_out, place, x.value, x.id]);      // moved a place
      }
      const lead = order[0] ? { handle: order[0].handle, name: order[0].name || order[0].handle, model: order[0].model } : null;
      return { made: made.map(x => ({ handle: x.handle, name: x.name, model: x.model, kind, place: x.place, list: list.handle, first: x.place === 1, lead })),
        gone: gone.map(r => ({ handle: r.handle, model: r.model })), moved: moved.map(r => ({ handle: r.handle, model: r.model, place: r.place })), lead, twice: dup };
    });
  }
  // Whether a model answers in writing: asked one short question with the member's key (a few tokens of theirs). A model
  // that did not answer is not asked again for a week (until the server starts again)
  const tried = new Map();
  async function answers(site, me, app, key, model) {
    const k = app.id + ':' + model, at = tried.get(k);
    if (at && Date.now() - at < 7 * 86400000) return false;
    let r = null; try { r = await tryIt(site, me, app, key, model); } catch (e) { r = null; }
    if (r && !r.error && String(r.text || '').trim()) { tried.delete(k); return true; }
    if (tried.size > 2000) tried.clear();
    tried.set(k, Date.now());
    return false;
  }
  // For each AI app: { app, name, who, added: [{ handle, name, model, kind, place, list, first }], offered, note }. note: why it was not asked, or what went wrong
  async function discover(site, me) {
    const out = []; out.made = new Map();
    for (const app of (await apps()).filter(a => a.service && typeof a.service.catalog === 'function')) {
      const row = { app: app.handle, name: app.name, who: app.service.who || '', added: [], failed: [], gone: [], twice: [], offered: 0, note: '' };
      out.push(row);
      const h = await held(q, me, app.id);
      if (!h) { row.note = Sx('SayNotConnected3fnt', "not connected"); row.off = true; continue; }
      let cat = null; try { cat = await app.service.catalog(h.key); } catch (e) { cat = null; }
      if (!cat || cat.error) { row.note = String((cat && cat.error) || Sx('SayNoAnswer6mnp', "no answer")); last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: row.note, ...(cat && cat.trouble ? { trouble: cat.trouble } : {}) }); continue; }
      { const l = last.get(me.id + ':' + app.id); if (!l || (!l.ok && l.trouble !== 'credit' && l.trouble !== 'busy')) last.set(me.id + ':' + app.id, { ok: true, at: Date.now() }); }      // a list of models says the key is accepted, not that the account behind it has credit      // its key answered: what All Agents says of it
      for (const kind of ['chat', 'image', 'video']) {
        const offered = (cat[kind] || []).filter(m => m && /^[\w.:/-]{1,120}$/.test(String(m.id)));
        for (const m of offered) if (m.created > 0) out.made.set(String(m.id).toLowerCase(), new Date(m.created * 1000).toISOString().slice(0, 10));      // when its maker says it was made: the index's release date where nothing better is known
        row.offered += offered.length;
        if (!offered.length) continue;
        const list = await listOf(app, kind); if (!list) continue;
        const listed = (kind === 'chat' ? await versions(app) : await mediaOf(app, kind)).map(v => v.model);
        let fresh = newOnes(offered, listed);
        if (fresh.length > 12) { row.note = (row.note ? row.note + '; ' : '') + fresh.length + ' ' + Sx('SayModelsItOffersAreNotListedTooManyAtOnceToBeN9787', "{} models it offers are not listed, too many at once to be new: none was added", kind); continue; }
        if (kind === 'chat' && fresh.length) {           // asked first: only a model that answers in writing is added
          const ok = [];
          for (const m of fresh) if (await answers(site, me, app, h.key, m.id)) ok.push(m); else row.failed.push(m.id);
          fresh = ok;
        }
        const mute = kind === 'chat' && typeof app.service.mute === 'function' && listed.some(m => app.service.mute(m));      // a version on the list that does not write
        if (fresh.length || mute) { const r = await settle(site, me, app, kind, list, { fresh }); row.added.push(...r.made); row.gone.push(...r.gone); row.twice.push(...(r.twice || [])); }
      }
    }
    const added = out.flatMap(r => r.added);
    const failed = out.flatMap(r => r.failed), gone = out.flatMap(r => r.gone), twice = out.flatMap(r => r.twice);
    log('[ai] new models for member ' + me.id + ': ' + (added.length ? added.map(a => a.model + ' (@' + a.handle + ', ' + a.kind + ', place ' + a.place + ')').join(', ') : 'none')
      + (failed.length ? '; did not answer: ' + failed.join(', ') : '') + (gone.length ? '; taken off a list: ' + gone.map(g => g.model + ' (@' + g.handle + ')').join(', ') : '')
      + (twice.length ? '; a user already, so not written again: ' + twice.map(t => t.model + ' (@' + t.handle + (t.why === 'route' ? ', until now ' + t.was + ' on a route' : ', the same name') + ')').join(', ') : '') + '; asked ' + out.filter(r => !r.note || r.offered).map(r => '@' + r.app + ' ' + r.offered).join(', ') + (out.some(r => r.note) ? '; ' + out.filter(r => r.note).map(r => '@' + r.app + ': ' + r.note).join('; ') : ''));
    return out;
  }




  // How the ledger writes each kind of link, read from its own type tree: the mark ("+#"), the name, the line about it.
  async function marks() {
    const t = await pub.types(q), of = id => t.byId.get(id) || null;
    return { of, mark: id => { const x = of(id); return x && x.sign ? (x.prefix || '') + x.sign : ''; } };
  }

  // What the post shows, made into what this AI can take: photos as bytes (made smaller where they are too large, and
  // where ffmpeg is here), or by their address; a video as it is for a service that watches video, and otherwise as
  // frames of it. Whatever cannot be shown is said in words, so the AI knows it is there.
  // A file is read once for every model that is shown it at the same moment, and made smaller once: a post asked of every
  // version of every app used to fetch its photo once for each of them. What was read is kept a minute, unless it is
  // large (a video), which is let go as soon as those waiting for it have it.
  const fileMemo = new Map();                                // 'read:<address>:<most>' or 'small:<address>' → { at, got }
  const fileOnce = (key, work) => {
    const now = Date.now();
    for (const [k, v] of fileMemo) if (now - v.at > 60000) fileMemo.delete(k);
    let v = fileMemo.get(key);
    if (!v) {
      v = { at: now, got: Promise.resolve().then(work) }; fileMemo.set(key, v);
      const mine = v;
      mine.got.then(r => { const size = Buffer.isBuffer(r) ? r.length : r && r.bytes ? r.bytes.length : 0; if (!r || size > 32 * MB) { if (fileMemo.get(key) === mine) fileMemo.delete(key); } }, () => { if (fileMemo.get(key) === mine) fileMemo.delete(key); });
    }
    return v.got;
  };
  const seen = (f, as, values = {}) => '@' + f.handle + ': ' + skill.line('SayWhatAnAICannotSee', as, values);      // what a file is to the model: attached, or why it is not
  async function seeable(svc, key, files, most = 12, taken = 0) {      // taken: the bytes other files of the same question took before
    const parts = [], said = [];
    let spent = taken;
    const room = n => spent + n <= svc.total;
    const photo = (f, got, bytes, type) => {
      if (bytes && bytes.length <= svc.inline && room(bytes.length) && (!svc.formats || svc.formats.includes(type))) { spent += bytes.length; parts.push({ image: true, type, b64: bytes.toString('base64') }); said.push(seen(f, 'photo')); return true; }
      return false;
    };
    for (const f of files.slice(0, most)) {
      if (f.kind === 'photo') {
        const got = await fileOnce('read:' + f.url + ':' + 25 * MB, () => media.read(f.url, 25 * MB));
        if (got && got.bytes && photo(f, got, got.bytes, got.type)) continue;
        if (got && got.bytes) { const small = await fileOnce('small:' + f.url, () => media.shrink(got.bytes, got.ext)); if (small && photo(f, got, small, 'image/jpeg')) continue; }
        if (svc.url && /^https:\/\//.test(f.url) && (!svc.formats || /\.(jpe?g|png)(\?|$)/i.test(f.url))) { parts.push({ image: true, url: f.url }); said.push(seen(f, 'photo by address')); continue; }
        said.push(seen(f, 'photo not shown'));
        continue;
      }
      if (f.kind === 'audio') { said.push(seen(f, 'voice note')); continue; }
      // a video
      const got = await fileOnce('read:' + f.url + ':' + 100 * MB, () => media.read(f.url, 100 * MB));
      if (!got || !got.bytes) { said.push(seen(f, got && got.big ? 'video too large' : 'video not read')); continue; }
      if (svc.video) {
        if (room(got.bytes.length)) { spent += got.bytes.length; parts.push({ video: true, type: got.type, b64: got.bytes.toString('base64') }); said.push(seen(f, 'video')); continue; }
        const uri = svc.upload ? await svc.upload(key, got.bytes, got.type, f.handle) : null;
        if (uri) { parts.push({ video: true, type: got.type, uri }); said.push(seen(f, 'video')); continue; }
      }
      const shots = await media.frames(got.bytes, got.ext, 6);
      if (shots) {
        const kept = [];
        for (const fr of shots.frames) if (fr.bytes.length <= svc.inline && room(fr.bytes.length)) { spent += fr.bytes.length; parts.push({ image: true, type: 'image/jpeg', b64: fr.bytes.toString('base64') }); kept.push(clock(fr.at)); }
        if (kept.length) { said.push(seen(f, 'video in frames', { length: clock(shots.length), count: kept.length, times: kept.join(', ') })); continue; }
      }
      said.push(seen(f, 'video not shown'));
    }
    return { parts, said, spent };
  }

  // The answer's words, made safe to publish: a reference stays a reference only when it names a user or a post that is
  // there, that the answer may point to, with a kind of link it may write. Anything else is kept as words: a zero-width
  // space after the @ or # stops it being read as a reference, so it neither links to anyone nor makes a new post.
  async function protocol(text, ok, budget) {
    const TOKEN = /(^|[^A-Za-z0-9_​])([-+!?:;.,|=_~^*]?)([@#])([A-Za-z0-9]{1,60})/g;
    const found = [...String(text).matchAll(TOKEN)];
    const handles = [...new Set(found.filter(m => m[3] === '@').map(m => m[4].toLowerCase()))], tags = [...new Set(found.filter(m => m[3] === '#').map(m => m[4].toLowerCase()))];
    const users = new Map((handles.length ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [handles]) : []).map(r => [r.handle.toLowerCase(), r]));
    const posts = new Map((tags.length ? await q(`SELECT p.id, p.hashtag, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE lower(p.hashtag) = ANY($1)`, [tags, LIMITS]) : []).map(r => [r.hashtag.toLowerCase(), r]));
    return String(text).replace(TOKEN, (all, lead, prefix, sign, name) => {
      const mark = prefix + sign, low = name.toLowerCase(), hit = sign === '@' ? users.get(low) : posts.get(low);
      // the reply to the post it answers is the lead's alone, written by this code: an idea that replies to it too would be a
      // second answer in its replies (#LearnMenchPlatform)
      const again = sign === '#' && hit && ok.answered && N(hit.id) === ok.answered && mark === ok.reply;
      const fine = !/^\d+$/.test(name) && hit && !again && ok.marks.has(mark) && (sign === '@' ? !ok.settings.has(N(hit.id)) : (hit.open || ok.posts.has(N(hit.id)))) && budget.left-- > 0;
      return fine ? lead + mark + (sign === '@' ? hit.handle : hit.hashtag) : lead + prefix + sign + '​' + name;
    });
  }

  // A post was published. If it references AI apps its author is connected to, or one exact model of such an app (the
  // user that stands for it, under the app's "Versions"), each is asked, and each answer is published in the Mench
  // protocol (see the top of this file). Nothing is awaited by the reader: the answers arrive when they are written.
  // Returns at once the handles that will answer.
  // The limits an answer must keep: every restriction on the post that asked, written as the post writes it. Null when one
  // of them cannot be written again, and then nothing is answered.
  async function keepOf(postId, m) {
    const limits = await q(`SELECT l.type, l.value, u.handle, b.hashtag FROM mench.links l LEFT JOIN mench.users u ON u.id = l.user_in LEFT JOIN mench.posts b ON b.id = l.post_out
      WHERE l.post_in = $1 AND l.type = ANY($2) ORDER BY l.id`, [postId, LIMITS]);
    const keep = limits.map(l => { const mark = m.mark(N(l.type)), name = l.handle || l.hashtag; return mark && name && mark.endsWith(l.handle ? '@' : '#') ? mark + name + (l.value ? ' ' + String(l.value).replace(/\s+/g, ' ').slice(0, 400) : '') : null; });
    if (keep.includes(null) || (keep.length && !m.mark(GRANT))) return null;
    const stop = keep.length ? await teams.stops(q, postId) : ''; if (stop) keep.push(stop);      // a task of a team answered: the answer goes no further than the task
    return keep;
  }
  // The note as it stands when an answer to it is written, which can be minutes after it was asked. Its limits: one limited
  // meanwhile was answered in the open, since they were read before the model was asked. And its hashtag: a reply to a name
  // nobody has any more makes a new, empty note of that name, so a note removed or renamed while a model was answering came
  // back as one. A note that is gone is answered to whoever asked alone: they paid for it, and it is counted. So is one that was
  // given other readers meanwhile, where the model was told a note one of them may not read (`told`; `past`: a batch says so itself).
  async function standsNow(p, me, m, { told = {}, past = false } = {}) {
    const [row] = await q(`SELECT hashtag FROM mench.posts WHERE id = $1`, [p.id]), alone = [m.mark(27984) + me.handle], keep = row ? await keepOf(p.id, m) : alone;
    return { hashtag: row ? row.hashtag : '', keep: keep === null || past || (row && !(await allMay(p, told))) ? alone : keep };
  }
  /* May everybody who reads the answer to this note read each of these: `asked`, what its writer put into the question themselves (the
     conversation it goes on, the notes it leads to), and `beside`, what is told besides (their context, pins, an agent's notebook), which
     whoever's key pays (`pays`) reads with the answer too? */
  async function allMay(p, { asked = [], beside = [], pays = 0 }) {
    for (const [ids, also] of [[asked, []], [beside, [pays].filter(Boolean)]]) { const want = [...new Set(ids.map(N))].filter(Boolean); if (want.length && (await readers.tells(await readers.everyone({ id: p.id, also }), want)).size < want.length) return false; }
    return true;
  }
  // a loop as it is named today, for the same reason: '' once it is gone
  const loopNow = async me => (me.viaLoop && me.loopTag ? ((await q(`SELECT hashtag FROM mench.posts WHERE lower(hashtag) = lower($1)`, [me.loopTag]))[0] || {}).hashtag || '' : '');
  // A key shared with a workspace answers only while two budgets hold: its owner's own (everything their keys pay for) and
  // the workspace's (everything billed to it), each read from that user's @AIHarness profile. '' when it may answer, else what to say.
  async function sharedStop(h, f) {
    if (!h || !h.shared) return '';
    const { owner, workspace } = h.shared;
    const bo = await budgetOf(owner, f, await harnessOf(owner)), bw = await budgetOf(workspace, f, await harnessOf(workspace), false, [BILLED]);
    if (bw.state === 'spent') return harness.sharedSpentSays(workspace.name, bw);
    if (bo.state === 'spent') return harness.sharedOwnerSays(workspace.name);
    return '';
  }

  /* ---------- a team: @AITeam ----------
     A post that references @AITeam and leads to other posts is worked on by a team. Each post it leads to is a part,
     answered in a reply by the model the rules choose for that part (apps/5705432.js, by the member's own choice of routing and
     their budget for one answer): a light part goes to a low cost model, a heavy one to a strong one. Then the post
     itself is answered with every part's answer in view: by the AI app the post names beside @AITeam, or the model the
     rules choose. Nothing is asked of a model to split the work or to choose who does what: the parts are the posts the
     member's post leads to, and the choosing is the router's. Every answer says what it took and that it is a team's,
     on its own post, so the whole run is read back from the ledger like any other. */
  const TEAM_MOST = 8;
  // the parts of a post: the posts it leads to that everybody who reads the answer may read, in its order (to: the note the answer goes to, where a reply set a workflow off)
  async function teamParts(me, p, to = p) {
    const rows = await q(`SELECT b.id, b.hashtag, b.body, b.creator FROM mench.links l JOIN mench.posts b ON b.id = l.post_out
      WHERE l.post_in = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY ${ledgerOrder.LEADS('l')} LIMIT 60`, [p.id, NEXT]), may = await readers.tells(await readers.everyone({ id: to.id }), [p.id, ...rows.map(r => r.id)]);
    if (to !== p && !may.has(N(p.id))) return [];
    const out = [];
    for (const r of rows.filter(x => may.has(N(x.id))).slice(0, TEAM_MOST)) { const body = await openBody({ id: r.id, body: r.body, creator: r.creator }, me); if (body !== null && body !== undefined) out.push({ id: N(r.id), hashtag: r.hashtag, body: String(body), creator: N(r.creator) }); }
    return out;
  }
  async function teamRun(site, me, p, { m, keep, set, f, parts, leads, teamApp, spaces = [], shared = null, code = false, may = turnOf(me) }) {
    const g = await guardOf(me, spaces), began = Date.now(), total = parts.length, box = () => (code ? { code: true } : {});
    // what one post weighs and is taken to cost, as wake works it out for the post that was published
    const shapeFor = async (post, kept) => {
      const tree = await treeOf(me, post, await readers.everyone({ id: post.id })), names = await pub.lookup(q, [post.body], []), files = [...(await filesOf(post.id)).slice(0, 12), ...tree.files];
      const text = pub.named(String(post.body || ''), names).trim(), told = await toldFor(site, me, post, text, g, 0, tree.ids);
      const s = shapeOf(me, text, { tree, files, thread: 0, through: false, extra: Math.min(told.chars, 60000), asks: await askedBy(p.id, post.id) });
      if (code) s.need.code = true;
      return { tree, s };
    };
    const pick = async (post, kept, skip) => { const { tree, s } = await shapeFor(post, kept), mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(post.hashtag)) : null;
      const r = route.choose(await candidates(me, f, skip, shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
      return { tree, s, r }; };
    // 1. the parts, at once: each by the model the rules choose for it
    const rootName = '#' + p.hashtag;
    await Promise.all(parts.map(async (part, i) => {
      const kept = await keepOf(part.id, m); if (kept === null) return;
      if (!may()) return;
      const { tree, s, r } = await pick(part, kept, new Set());
      if (!r || !r.pick) { if (r && r.capped) await failedAt(site, me, part.id, teamApp.id, '', harness.BORN.answerCap); return; }
      if (await sharedStop(r.pick.h, f)) { await failedAt(site, me, part.id, r.pick.the.id, r.pick.h.model, harness.BORN.spent); return; }
      const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]];
      await answer(site, me, part, r.pick.the, r.pick.h, { m, keep: kept, tree, via: { auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label), team: harness.teamPartSays(i + 1, total, rootName), fallback: set.fallback, policy: r.policy, ...box(r.pick.the) } })
        .catch(e => log('[ai] part ' + (i + 1) + ' of the team for #' + p.hashtag + ' was not answered: ' + String(e && e.message || e).slice(0, 160)));
    }));
    // 2. what each part came to: the newest answer an AI wrote to it for this member since the team began
    const done = [];
    for (const [i, part] of parts.entries()) {
      const [a] = await q(`SELECT a.id, a.hashtag, a.body, a.creator, u.handle, u.name FROM mench.links l JOIN mench.posts a ON a.id = l.post_in JOIN mench.users u ON u.id = a.creator JOIN mench.chains c ON c.id = a.id
        WHERE l.post_out = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND c.time >= $5
          AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = a.id AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($4)) ORDER BY a.id + 0 DESC LIMIT 1`, [part.id, REPLY, me.id, ASKS, new Date(began - 2000)]);
      if (!a) continue;
      const names = await pub.lookup(q, [a.body, part.body], []), words = pub.named(String(a.body || ''), names).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();      // its words, without the lines that reference
      done.push({ n: i + 1, part, id: N(a.id), hashtag: a.hashtag, by: a.handle, name: a.name || a.handle, words: words.slice(0, 3500), title: (pub.named(String(part.body || ''), names).split('\n').find(l => l.trim()) || '').slice(0, 140) });
    }
    if (!done.length) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: harness.teamNoneSays(total) }); log('[ai] the team for #' + p.hashtag + ' answered none of its ' + total + ' parts, for member ' + me.id); return; }
    const said = skill('DrawATeamsAnswersTogether', { parts: done.map(d => ({ n: d.n, part: d.part.hashtag, title: d.title, by: d.by, answer: d.hashtag, words: d.words })), missing: total - done.length, total });
    const team = harness.teamLeadSays(done.length, total, [...new Set(done.map(d => d.name))].join(', ')), view = { teamSaid: said, teamIds: done.map(d => d.id), team };
    // 3. the post itself: by the apps it names beside @AITeam, or the model the rules choose for it
    if (leads.length) { for (const r of leads) { if (!may() || await sharedStop(r.h, f)) continue; await answer(site, me, p, r.app, r.h, { m, keep, via: { ...view, fallback: set.fallback && leads.length === 1, policy: set.policy, ...box(r.app) } }).catch(e => log('[ai] the lead of the team for #' + p.hashtag + ' did not answer: ' + String(e && e.message || e).slice(0, 160))); } }
    else {
      const { tree, s, r } = await pick(p, keep, new Set());
      if (!r || !r.pick) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: r && r.capped ? harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '') : harness.noneSays(teamApp.handle), ...(r && r.capped ? { guard: true } : {}) }); return; }
      const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]];
      if (may() && !(await sharedStop(r.pick.h, f))) await answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { ...view, auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label), fallback: set.fallback, policy: r.policy, ...box(r.pick.the) } });
    }
    log('[ai] the team for #' + p.hashtag + ' answered ' + done.length + ' of ' + total + ' parts and the post itself, for member ' + me.id);
  }

  /* ---------- a workflow: @AIWorkflow ----------
     A post that references @AIWorkflow and leads to other posts is a workflow: the posts it leads to are its steps.
     A run does them in order. Each step is answered in a reply to the post that set the run off (the workflow itself,
     or a reply its writer wrote to it: on the site, or through the API, which is how something outside Mench calls
     it), with the answers of the steps before it in view. A step is answered by the AI app the workflow names beside
     @AIWorkflow, or the model the rules choose for that step. It ends at the first step that is not answered.
     What sets one off: publishing it; its @Loops schedule, as any loop; and every reply of its writer to it. Nothing
     is asked of a model to decide what a run does: the steps are posts, their order is the ledger's. A step that names a
     connection of its member reads through it, and proposes changes for approval, only in a run a person started
     signed in on the site: never in one a loop, an agent or an API key set off (as for every answer).
     Each run is a link of the hidden type @WorkflowRun at the workflow: the member at the post, its number the minute
     it began, its value what set it off and how far it came. */
  // the workflow a post replies to, when both are this member's: { id, hashtag, body, creator } or null
  async function flowAbove(me, postId, flowId) {
    const [w] = await q(`SELECT o.id, o.hashtag, o.body, o.creator FROM mench.links l JOIN mench.posts o ON o.id = l.post_out
      WHERE l.post_in = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND o.creator = $3
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = o.id AND k.user_in = $4 AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '') ORDER BY l.id LIMIT 1`, [postId, REPLY, me.id, flowId]);
    if (!w) return null;
    const body = await openBody({ id: w.id, body: w.body, creator: w.creator }, me);
    return body === null || body === undefined ? null : { id: N(w.id), hashtag: w.hashtag, body: String(body), creator: N(w.creator) };
  }
  // the AI apps a post names that this member can ask, each with the model that answers for them: [{ app, h }]
  async function leadsOf(me, postId, shared) {
    const all = await apps(), refs = new Set((await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL`, [postId])).map(r => N(r.user_in))), out = [];
    for (const a of all) { if (!a.service || !refs.has(a.id)) continue; const h = (shared && shared.get(a.id)) || await held(q, me, a.id); if (h) out.push({ app: a, h: { key: h.key, model: await latest(me, a, h), conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) } }); }
    return out;
  }
  const flowing = new Set();                                 // the runs under way: one post sets off one run at a time
  // whether a post references @CodeSandbox (a workflow that does: every run of it may run code, whatever set it off)
  const namesBox = async postId => { const id = (await idsOf(q, [harness.BORN.sandbox]))[harness.BORN.sandbox]; return !!id && (await q(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [postId, id])).length > 0; };
  async function flowRun(site, me, w, input, { m, set, f, steps, flowApp, spaces = [], shared = null, code = false, may = turnOf(me) }) {
    const key = me.id + ':' + input.id; if (flowing.has(key)) return; flowing.add(key);
    const box = () => (code ? { code: true } : {});
    const minute = Math.floor(Date.now() / 60000), total = steps.length, own = input.id === w.id, done = [];
    let why = '';
    try {
      const g = await guardOf(me, spaces), keep = await keepOf(input.id, m), leads = await leadsOf(me, w.id, shared);
      if (keep === null) { why = Sx('SayThisNoteCarriesALimitAnAnswerCouldNotKeepSoN0enb', "This note carries a limit an answer could not keep, so nothing was asked"); return; }
      const names = await pub.lookup(q, [w.body, ...steps.map(x => x.body)], []), wTitle = (pub.named(String(w.body || ''), names).split('\n').find(l => l.trim()) || '').slice(0, 140);
      for (const [i, step] of steps.entries()) {
        if (!may()) { why = manySays(); break; }
        const words = pub.named(String(step.body || ''), names).trim(), title = (words.split('\n').find(l => l.trim()) || '').slice(0, 140), began = Date.now();
        // what this step is told: the workflow, its own words, and what the steps before it came to
        const also = skill('DoOneStepOfAWorkflow', { workflow: w.hashtag, title: wTitle, member: me.handle, total, n: i + 1, step: step.hashtag, words: words.slice(0, 6000), done: done.map(d => ({ n: d.n, step: d.step.hashtag, title: d.title, by: d.by, answer: d.hashtag, words: d.words })) });
        // who answers it: the app the workflow names, or the model the rules choose for this step (by what it is and the AI commands it references)
        let app = null, h = null, auto = '', policy = set.policy;
        if (leads.length) ({ app, h } = leads[0]);
        else {
          const told = await toldFor(site, me, input, pub.named(String(input.body || ''), await pub.lookup(q, [input.body], [])).trim(), g), s = shapeOf(me, words + '\n' + String(input.body || ''), { tree: null, files: [], thread: 1, through: false, extra: Math.min(told.chars, 60000) + also.length, asks: await askedBy(w.id, step.id) });
          const mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(step.hashtag)) : null;
          if (code) s.need.code = true;
          const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
          if (!r || !r.pick) { if (r && r.capped) await failedAt(site, me, input.id, flowApp.id, '', harness.BORN.answerCap); why = harness.flowStopSays(i + 1); break; }
          app = r.pick.the; h = r.pick.h; policy = r.policy; auto = harness.autoSays(r, s.w, r.pick.name, 0, (await titles([POLICY[r.policy]]))[POLICY[r.policy]]);
        }
        if (await sharedStop(h, f)) { await failedAt(site, me, input.id, app.id, h.model, harness.BORN.spent); why = harness.flowStopSays(i + 1); break; }
        await answer(site, me, input, app, h, { m, keep, via: { teamSaid: also, teamIds: done.map(d => d.id), flow: harness.flowStepSays(i + 1, total, title, '#' + w.hashtag), actPost: step, ...(auto ? { auto } : {}), fallback: set.fallback, policy, ...box(app) } })
          .catch(e => log('[ai] step ' + (i + 1) + ' of the workflow #' + w.hashtag + ' was not answered: ' + String(e && e.message || e).slice(0, 160)));
        // what it came to: the newest answer an AI wrote to the post that set the run off, for this member, since this step began
        const [a] = await q(`SELECT a.id, a.hashtag, a.body, u.handle FROM mench.links l JOIN mench.posts a ON a.id = l.post_in JOIN mench.users u ON u.id = a.creator JOIN mench.chains c ON c.id = a.id
          WHERE l.post_out = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND c.time >= $5
            AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = a.id AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($4)) ORDER BY a.id + 0 DESC LIMIT 1`, [input.id, REPLY, me.id, ASKS, new Date(began - 2000)]);
        if (!a) { why = harness.flowStopSays(i + 1); break; }
        const an = await pub.lookup(q, [a.body], []), text = pub.named(String(a.body || ''), an).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
        done.push({ n: i + 1, step, id: N(a.id), hashtag: a.hashtag, by: a.handle, title, words: text.slice(0, 3500) });
      }
    } catch (e) { why = why || Sx('SayItCouldNotBeRun0nh6', "it could not be run"); log('[ai] the workflow #' + w.hashtag + ' failed for member ' + me.id + ': ' + String(e && e.message || e).slice(0, 200)); }
    finally {
      flowing.delete(key);
      const type = (await idsOf(q, [harness.BORN.flowRun]).catch(() => ({})))[harness.BORN.flowRun], says = harness.flowRunSays('#' + input.hashtag, own, done.length, total, why);
      if (type) await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, type, me.id, w.id, minute, says]).catch(e => log('[ai] a run of the workflow #' + w.hashtag + ' was not noted: ' + String(e && e.message).slice(0, 120)));
      last.set(me.id + ':' + flowApp.id, done.length === total ? { ok: true, at: Date.now(), post: input.hashtag } : { ok: false, at: Date.now(), error: says });
      log('[ai] the workflow #' + w.hashtag + ' ran for member ' + me.id + (own ? '' : ', set off by #' + input.hashtag) + ': ' + done.length + ' of ' + total + ' steps answered');
    }
  }
  // A workflow as its page says it: how many steps, and for its writer its latest runs: { steps, runs: [{ at, says }] } or null when the post is none
  async function flowOf(me, postId) {
    const B = harness.BORN, at = await idsOf(q, [B.flow, B.flowRun]); if (!at[B.flow]) return null;
    const [is] = await q(`SELECT p.creator, (SELECT count(*)::int FROM mench.links n WHERE n.post_in = p.id AND n.type = 4228 AND n.user_in IS NULL AND n.user_out IS NULL) AS steps FROM mench.posts p WHERE p.id = $1
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = p.id AND k.user_in = $2 AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '')`, [postId, at[B.flow]]);
    if (!is || !is.steps) return null;
    const mine = !!me && N(is.creator) === me.id;
    const runs = mine && at[B.flowRun] ? (await q(`SELECT l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = $1 AND l.post_out = $2 AND l.user_in = $3 ORDER BY l.id DESC LIMIT 5`, [at[B.flowRun], postId, me.id])).map(r => ({ at: r.time, says: String(r.value || '') })) : [];
    return { steps: Math.min(N(is.steps), TEAM_MOST), mine, runs };
  }

  // A2A agents (apps/5707369.a2aout.js): a post that names an agent its writer connected is sent to that agent, and what the
  // agent answers is a post like any answer. No AI app is asked for it, and no token is spent.
  const agentsOut = pms ? require('./apps/5707369.a2aout')({ q, pool, pub, pms, idsOf, log, write: work => write(work), add: (...a) => add(...a), protocol: (...a) => protocol(...a), keepOf: (...a) => keepOf(...a), standsNow: (...a) => standsNow(...a), marks: () => marks(),
    guardOf: (...a) => guardOf(...a), spacesFor: (...a) => spacesFor(...a), failedAt: (...a) => failedAt(...a), mayAsk: me => asked(me.id, 60), openBody }) : null;
  /* ---------- a ranking: @AIRanking ----------
     "Because all these different models are trying to rank the same eight products, one of them would first go and
     create these eight products on the Mench chain as users... What we don't want to happen is that they each go and,
     at the same time, create different users for the same vacuum."
     A post that references @AIRanking is answered in order (rank.js says what each post holds). That reference is the one
     thing that asks for a ranking. "This arbitrary assignment of logic is frowned upon within the Mench protocol because
     everything needs to be defined by either a Mench user or a post ... every time that special user is referenced, the
     user can expect the results to be ranked in a certain way."
       1. one model goes first and lists the things. Each becomes a user, made once, or is found again;
       2. every model asked ranks those same users, at once: its answer ends with a line for each, the user and its place;
       3. the model that went first answers the post itself with every order in view, the places by average under it.
     Who goes first: the AI app or the model the post names itself, first in its own order; else the app its writer
     chose as @AIOrchestrator in their @AIHarness profile, when it is one of those asked; else the best scored of the
     models asked. None of it is decided by a model, and each post of the run says what it took, like any answer.
     Where the model that goes first finds no set of things in the post, what it wrote is its own answer, and the rest
     answer the post as any post is answered: nothing was spent to find out. */
  const THING_COVER = 'far fa-cube', THINGS_AN_HOUR = 150, making = often();
  // The things of a list, each as a user: found again, or made. Found: a user the post itself references that the model
  // names by its handle (its writer named it), or a user under @RankedThings of the same name, whatever its spacing and
  // case. Made: a user written by the model that listed it, placed under @RankedThings, its name and what it is taken
  // from the model's words with nothing in them a post would read as a reference. Under the ledger's writer lock, so
  // two lists written at the same moment never make the same thing twice.
  // The things a post references already: the users it names that are placed under @RankedThings, in its own order.
  // Its writer chose them before publishing (readDraft, draftThings), or wrote their handles. Two or more are the set a
  // ranking of that post is of: every one of them and no other, so nothing is listed anew and nothing is made.
  async function thingsIn(p) {
    const list = (await idsOf(q, [harness.BORN.things]))[harness.BORN.things];
    if (!list) return [];
    return (await q(`SELECT u.id, u.handle, u.name, min(l.num) AS at FROM mench.links l JOIN mench.users u ON u.id = l.user_in
      WHERE l.post_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links t WHERE t.user_in = $2 AND t.user_out = u.id AND t.type = ANY($3) AND t.post_in IS NULL AND t.post_out IS NULL)
      GROUP BY u.id, u.handle, u.name ORDER BY 4 NULLS LAST, u.id LIMIT ${ranking.MOST.things * 2}`, [p.id, list, PLACED])).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle }));
  }
  async function thingsMade(site, me, by, p, things) {
    const at = await idsOf(q, [harness.BORN.things]), list = at[harness.BORN.things];
    if (!list) return null;
    // (`p` is null for a post still being written, read before it is published: nothing is referenced by a post yet)
    const quiet = await settings(), files = new Set(p ? (await filesOf(p.id)).map(x => String(x.handle).toLowerCase()) : []), asking = new Set((await apps()).filter(a => !a.service).map(a => a.id));      // (@AllAIAgents, @AIRanking and the like say who is asked: never a thing to rank)
    const named = new Map((p ? await q(`SELECT DISTINCT u.id, u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = $1 AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL`, [p.id]) : [])
      .filter(u => !quiet.has(N(u.id)) && !asking.has(N(u.id)) && N(u.id) !== me.id && !files.has(String(u.handle).toLowerCase())).map(u => [String(u.handle).toLowerCase(), u]));
    const recent = making.did(me.id);
    return write(async run => {
      const known = new Map((await run(`SELECT u.id, u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = ANY($2) AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY u.id DESC LIMIT 20000`, [list, PLACED])).map(u => [ranking.key(u.name), u]));
      const out = [], seen = new Set();
      let made = 0;
      for (const t of things) {
        const old = (t.handle && named.get(t.handle.toLowerCase())) || known.get(ranking.key(t.name));
        if (old) { if (!seen.has(N(old.id))) { seen.add(N(old.id)); out.push({ id: N(old.id), handle: old.handle, name: old.name || old.handle, facts: t.facts, made: false }); } continue; }
        if (recent.length + made >= THINGS_AN_HOUR) throw new Say(Sx('SayThatIsALotOfNewThingsToRankInOneHourTryAgain2d7n', "That is a lot of new things to rank in one hour. Try again a little later"));
        const handle = await freeHandle(run, ranking.handleFor(t.name) || t.name);
        const id = await add(run, site, by.id, USER, { value: '@' + handle + '\n' + THING_COVER + '\n' + t.name + (t.about ? '\n' + t.about : '') });
        await add(run, site, by.id, INCLUDE, { user_in: list, user_out: id });
        known.set(ranking.key(t.name), { id, handle, name: t.name }); seen.add(id);
        out.push({ id, handle, name: t.name, facts: t.facts, made: true }); made++;
      }
      if (made) making(me.id, Infinity, made);
      return { things: out, made, found: out.length - made };
    });
  }
  // The table of a ranking, read from the ledger (rank.js). For a post: the list among its replies (the newest reply that
  // references @RankedThings), the things it lists (the users it references between @RankedThings and @AIRanking, each
  // with the rest of its line), and every later reply that gives two or more of those things a place: a column each,
  // the newest of each writer, a person's as much as a model's. Only the replies this reader may open. Null where the
  // post has no list.
  // the two users a ranking is read by, found by the handles they were born with
  async function rankIds() {
    const at = await idsOf(q, [harness.BORN.things, harness.BORN.rank]);
    return at[harness.BORN.things] && at[harness.BORN.rank] ? { things: at[harness.BORN.things], rank: at[harness.BORN.rank] } : null;
  }
  async function rankingOf(me, postId) {
    const ids = await rankIds();
    if (!ids) return null;
    const mine = me ? me.id : 0;
    const [has] = await q(`SELECT 1 AS n FROM mench.links l JOIN mench.links k ON k.post_in = l.post_in AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL
      WHERE l.post_out = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL LIMIT 1`, [postId, REPLY, ids.things]);
    if (!has) return null;
    const replies = await q(`SELECT a.id, a.hashtag, a.creator, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.posts a ON a.id = l.post_in JOIN mench.users u ON u.id = a.creator
      WHERE l.post_out = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL
        AND ((${OPEN.replace('$L', '$3').replace(/p\.id/g, 'a.id')}) OR a.creator = $4 OR ${GRANTED('a', '$4')})
      ORDER BY a.id`, [postId, REPLY, LIMITS, mine]);
    if (!replies.length) return null;
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id);
    const refs = await q(`SELECT l.post_in, l.user_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.type = ANY($2) ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [replies.map(r => r.id), kinds]);
    const of = id => refs.filter(r => N(r.post_in) === N(id)), lists = replies.filter(r => of(r.id).some(x => N(x.user_in) === ids.things));
    const L = lists[lists.length - 1];
    if (!L) return null;
    const lr = of(L.id), from = lr.findIndex(x => N(x.user_in) === ids.things), to = lr.findIndex((x, i) => i > from && N(x.user_in) === ids.rank);
    if (to <= from) return null;                             // a list is closed by @AIRanking: without it, where the things end cannot be told
    const facts = new Map();
    for (const x of lr.slice(from + 1, to)) if (!facts.has(N(x.user_in))) facts.set(N(x.user_in), String(x.value || ''));
    if (facts.size < 2) return null;
    const users = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...facts.keys()]])).map(u => [N(u.id), u]));
    const things = [...facts.keys()].filter(id => users.has(id)).map(id => { const u = users.get(id); return { id, handle: u.handle, name: u.name || u.handle, cover: u.cover, facts: facts.get(id) }; });
    const who = r => ({ id: N(r.id), hashtag: r.hashtag, by: N(r.creator), handle: r.handle, name: r.name || r.handle, cover: r.cover });
    const cols = new Map();
    let sum = null;
    for (const r of replies) {
      if (N(r.id) <= N(L.id)) continue;
      const ranks = new Map(), mine$ = of(r.id);
      for (const x of mine$) { const n = ranking.placeOf(x.value); if (n !== null && facts.has(N(x.user_in))) ranks.set(N(x.user_in), n); }      // the last line a post gives a thing is its place
      if (ranks.size > 1) { cols.delete(N(r.creator)); cols.set(N(r.creator), { ...who(r), ranks }); }
      else if (N(r.creator) === N(L.creator) && mine$.some(x => N(x.user_in) === ids.rank) && mine$.filter(x => facts.has(N(x.user_in))).length > 1) sum = who(r);
    }
    const columns = [...cols.values()].sort((a, b) => a.id - b.id);
    return { post: N(postId), list: who(L), sum, columns, things: ranking.tableOf(things, columns) };
  }
  // The same, as a page is given it. A post that is part of a ranking (the list, an order, the sum-up) shows the table of
  // the post it answers, and says which post that is.
  async function rankingFor(me, postId) {
    let t = await rankingOf(me, postId), of = '';
    if (!t) {
      const ids = await rankIds();
      if (!ids) return null;
      const [up] = await q(`SELECT o.id, o.hashtag FROM mench.links l JOIN mench.posts o ON o.id = l.post_out WHERE l.post_in = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = $1 AND k.user_in = ANY($3::bigint[]) AND k.user_out IS NULL AND k.post_out IS NULL) ORDER BY l.id LIMIT 1`, [postId, REPLY, [ids.things, ids.rank]]);
      t = up ? await rankingOf(me, up.id) : null;
      if (!t || ![t.list.id, ...(t.sum ? [t.sum.id] : []), ...t.columns.map(c => c.id)].includes(N(postId))) return null;
      of = up.hashtag;
    }
    const one = c => ({ hashtag: c.hashtag, handle: c.handle, name: c.name, cover: c.cover, ...(c.id === N(postId) ? { here: true } : {}) });
    return { ...(of ? { of } : {}), list: one(t.list), ...(t.sum ? { sum: one(t.sum) } : {}), columns: t.columns.map(one),
      things: t.things.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, facts: x.facts, ranks: x.ranks, count: x.count, mean: x.mean === null ? null : ranking.meanSays(x.mean), place: x.place })) };
  }
  // who goes first: { r: the one of those asked, why: 'only' | 'named' | 'chosen' | 'best', next: the rest of those asked, best scored first }
  // (the scores are those All Models adds up from the ledger; of equals, and where nothing is scored, the first asked comes first)
  async function rankLead(me, f, ready, firstNamed, set, shared) {
    if (ready.length === 1) return { r: ready[0], why: 'only', next: [] };
    const cands = await candidates(me, f, new Set(), shared).catch(() => []), scoreOf = r => { const c = cands.find(x => x.app === r.app.id && x.h.model === r.h.model); return c && c.score !== null && c.score !== undefined ? N(c.score) : -1; };
    const byScore = ready.map((r, i) => ({ r, s: scoreOf(r), i })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.r), chosen = set.lead ? ready.find(x => x.app.id === set.lead) : null;
    const r = firstNamed || chosen || byScore[0];
    return { r, why: firstNamed ? 'named' : chosen ? 'chosen' : 'best', next: byScore.filter(x => x !== r) };
  }
  async function rankRun(site, me, p, { m, keep, set, f, ready, firstNamed, tree, together, shared, turn = turnOf(me) }) {
    const lead = await rankLead(me, f, ready, firstNamed, set, shared);
    const field = lead.why === 'chosen' ? (await titles([harness.BORN.lead]))[harness.BORN.lead] || '' : '';
    // whether one of those asked may be: the post's turn in the hour (one for the whole ranking), and a shared key's own
    // budgets. A model that is not asked is said so, once, where its member looks: nobody is passed over without a word
    const told = new Set();
    const may = async r => {
      if (!turn()) { if (!told.has(r)) { told.add(r); last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: manySays() }); } return false; }
      const no = await sharedStop(r.h, f); if (!no) return true;
      if (!told.has(r)) { told.add(r); last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: no, budget: true }); await failedAt(site, me, p.id, r.app.id, r.h.model, harness.BORN.spent); }
      return false;
    };
    const ask = (r, via, t = tree) => answer(site, me, p, r.app, r.h, { m, keep, tree: t, via: { ...(r.via || {}), ...via, fallback: false, policy: r.policy || set.policy, together } })
      .catch(e => { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] a ranking of #' + p.hashtag + ': @' + r.app.handle + ' did not answer: ' + String(e && e.message || e).slice(0, 200)); return null; });
    // 1. the list: one model reads the post and names the things, each a user. Where the one that goes first does not
    //    answer (its credit, its key, its service), the next best scored of those asked goes first in its place
    const down = new Set(), chosen = await thingsIn(p).catch(() => []), given = chosen.length > 1 ? chosen : null;
    const thing = t => '@' + t.handle + ' (' + t.name + ')' + (t.facts ? ': ' + t.facts : '');
    const givenSaid = given ? { teamSaid: skill.both('GatherTheFactsToRankBy', { things: given.map(t => '@' + t.handle + ' (' + t.name + ')').join('\n') }).text } : {};
    let list = null, first = null;
    for (const r of [lead.r, ...lead.next]) {
      if (!(await may(r))) continue;
      first = r;
      list = await ask(r, { rank: { step: 'list', why: r === lead.r ? lead.why : 'next', asked: ready.length, field, given }, ...givenSaid });
      if (list) break;
      down.add(r);
    }
    const things = list && list.things && list.things.length > 1 ? list.things : null, up = ready.filter(r => !down.has(r));
    if (!things) {      // nothing to rank, and what it wrote is its own answer; or nobody answered. The rest answer the post as any post is answered
      await Promise.all(up.filter(r => r !== first).map(async r => { if (await may(r)) await ask(r, {}); }));
      log('[ai] #' + p.hashtag + ' was asked as a ranking and ' + (list ? 'holds no set of things to rank' : 'none of the models asked listed its things') + ': answered as any post, for member ' + me.id);
      return;
    }
    // 2. every model asked ranks the same things, at once
    const said = skill.both('RankTheSameThings', { list: list.hashtag, things: things.map(thing).join('\n') }).text;
    await Promise.all(up.map(async r => { if (await may(r)) await ask(r, { rank: { step: 'rank', things, list: list.hashtag }, teamSaid: said, teamIds: [N(list.id)] }); }));
    // 3. the sum-up: the model that listed answers the post itself, with every order in view. With one order or none there is nothing to sum up
    const t = await rankingOf(me, p.id).catch(() => null);
    if (!t || t.columns.length < 2) { log('[ai] the ranking of #' + p.hashtag + ' has ' + (t ? t.columns.length : 0) + ' orders: nothing to sum up, for member ' + me.id); return; }
    const bodies = new Map((await q(`SELECT id, body FROM mench.posts WHERE id = ANY($1::bigint[])`, [t.columns.map(c => c.id)])).map(r => [N(r.id), String(r.body || '')]));
    const names = await pub.lookup(q, [...bodies.values()], []);
    const wordsOf = id => pub.named(bodies.get(id) || '', names).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2500);      // its words, without the lines that reference
    const sums = skill.both('SumUpEveryRanking', { orders: t.columns.length, count: t.things.length, list: list.hashtag,
      things: t.things.map(x => ({ place: x.place, handle: x.handle, name: x.name, facts: x.facts, mean: x.mean === null ? '' : ranking.meanSays(x.mean), ranks: t.columns.map((c, i) => x.ranks[i] === null ? '' : c.name + ' ' + x.ranks[i]).filter(Boolean).join(', ') })),
      said: t.columns.map(c => ({ by: c.name, note: c.hashtag, words: wordsOf(c.id) })) }).text;
    if (await may(first)) await ask(first, { rank: { step: 'sum', table: t, list: list.hashtag }, teamSaid: sums, teamIds: [N(list.id), ...t.columns.map(c => c.id)] }, null);
    log('[ai] the ranking of #' + p.hashtag + ': ' + things.length + ' things listed in #' + list.hashtag + ', ' + t.columns.length + ' of ' + ready.length + ' models gave an order, for member ' + me.id);
  }

  async function wake(site, me, post) {
    const out = await wakeApps(site, me, post);
    if (!agentsOut || out.stopped) return out;               // a post one of its writer's own rules kept from every AI goes to no agent either
    let more = null; try { more = await agentsOut.wake(site, me, post); } catch (e) { log('[a2a] the agents #' + (post && post.hashtag) + ' names were not asked: ' + String(e && e.message || e).slice(0, 200)); }
    if (!more || (!more.length && !more.held.length && !more.stopped)) return out;
    const all = [...new Set([...out, ...more])]; all.batched = out.batched || [];
    if (more.stopped) all.stopped = more.stopped;
    const unasked = [...(out.held || []), ...more.held];    // an AI a reply could not ask (wakeApps), an agent a post names that was not sent it
    if (unasked.length) all.held = unasked;
    return all;
  }
  async function wakeApps(site, me, post, opts = {}) {      // opts.again: [{ app, model }], the answers a restart cut off (askAgain), or with `hand` the ones that did not come, asked once more by their member (askOnceMore): only they are asked
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), all = await apps();
    // An edited post asks only what the edit added: `post.added`, the users and posts it did not reference before
    // (publish.js). A new post has no `added` and asks everything it references, as before.
    const only = post && post.added ? { users: (post.added.users || []).map(N), posts: (post.added.posts || []).map(N) } : null;
    const every = (await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND type = ANY($2) AND user_out IS NULL`, [post.id, kinds])).map(r => N(r.user_in)), refs = every.filter(id => !only || only.users.includes(id));
    // a note that is itself what an AI is told (a skill, an instruction, a memory) names a command because it is about it: it asks nobody by it
    if (refs.some(id => all.some(a => a.command && a.id === id)) && await tellsAI(every)) for (const a of all) if (a.command) { const i = refs.indexOf(a.id); if (i >= 0) refs.splice(i, 1); }
    // A reply to a post an AI wrote is asked of that AI as if it were referenced: the version that wrote it, or the app. As
    // with any reference, only when the member who replies has that AI connected with their own key. `replied`: the writers
    // the post does not reference itself, so that every one of them that is an AI's user is asked (replies.js).
    const replied = [];
    for (const r of await q(`SELECT DISTINCT o.creator FROM mench.links l JOIN mench.posts o ON o.id = l.post_out WHERE l.post_in = $1 AND l.type = ANY($2) AND l.user_in IS NULL AND l.user_out IS NULL AND ($3::bigint[] IS NULL OR l.post_out = ANY($3::bigint[]))`, [post.id, [31834, 42337, 1734047], only ? only.posts : null]))
      if (!refs.includes(N(r.creator))) { refs.push(N(r.creator)); replied.push(N(r.creator)); }
    // @AIFollowUps (harness.js): where the member chose so, or the reply says so itself, it asks only what it references, as any
    // post does. Their choices are read only where a reply is in play. (An answer asked again after a restart is the question it
    // was.)
    let followUps = true;
    if (replied.length && !opts.again) { const c = await harnessOf(me, post.id).catch(() => null), version = every.includes(N((await idsOf(q, ['AIEdit'])).aiedit));      // (a new version of the note it answers, offered to its writer, is no question)
      if (version || (c && !c.followUps)) { followUps = false; for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; } }
    // @AIWorkflow: a reply its writer writes to a workflow of theirs sets off a run on that reply (flowRun); an edit, only where it made the post that reply
    const flowApp = all.find(a => a.flow), above0 = flowApp && (!only || only.posts.length) ? await flowAbove(me, post.id, flowApp.id) : null, above = above0 && (!only || only.posts.includes(N(above0.id))) ? above0 : null;
    if (!refs.length && !above) return [];
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.posts p WHERE p.id = $1`, [post.id]);
    if (!p || N(p.creator) !== me.id) return [];
    p.body = await openBody(p, me);                                                  // a limited post (a message, say) is read only by those it is for
    if (p.body === null) return [];
    // which models: an app referenced by its own user answers with the model the member chose; a model referenced by the
    // user that stands for it answers as that model; @AllAIAgents asks every app the member has connected
    const named = await q(`SELECT u.id, coalesce(nullif(lu.value, ''), u.name) AS name, lv.user_in AS app FROM mench.links lu JOIN mench.users u ON u.id = lu.user_out JOIN mench.users v ON v.id = lu.user_in
      JOIN mench.links lv ON lv.user_out = v.id AND lv.type = $3 AND lv.post_in IS NULL AND lv.post_out IS NULL
      WHERE lu.type = $3 AND lu.user_out = ANY($1) AND lv.user_in = ANY($2) AND ${BORN('v')} LIKE '%versions' AND lu.post_in IS NULL AND lu.post_out IS NULL`, [refs, all.map(a => a.id), INCLUDE]);
    const want = new Map();                                  // app id → the models asked of it: LATEST, EACH, or a model id
    const LATEST = '\u0000latest', EACH = '\u0000each';
    const add = (appId, model) => { if (!want.has(appId)) want.set(appId, new Set()); want.get(appId).add(model); };
    const each = all.some(a => a.every && refs.includes(a.id));
    // @AIRanking (rank.js): referenced with no AI app beside it, every app its writer connected ranks, as with @AllAIAgents
    const rankApp = all.find(a => a.rank), ranksNamed = !!rankApp && refs.includes(rankApp.id);
    // (a command that only says something beside an AI app, as @DeepThinking does, is no AI app beside it: rank.js, alone)
    const everyone = refs.includes(ALL) || (ranksNamed && ranking.alone(all, refs, rankApp.id, named.length));
    for (const a of all) if (a.service) {
      if (refs.includes(a.id) || everyone) add(a.id, LATEST);
      if (each) add(a.id, EACH);
    }
    for (const v of named) add(N(v.app), String(v.name));
    // @DefaultAI (apps/3895805.js): the member's default answers, as if the post had referenced it by its own name: the AI
    // app (with the model it answers with today) or the one version they chose
    { const dfltApp = all.find(a => a.dflt && refs.includes(a.id));
      if (dfltApp) { const d = await features.defaultOf(me).catch(() => null);
        if (d) { add(d.app.id, d.model || LATEST); last.set(me.id + ':' + dfltApp.id, { ok: true, at: Date.now(), post: p.hashtag }); }
        else last.set(me.id + ':' + dfltApp.id, { ok: false, at: Date.now(), error: Sx('SayYouHaveNoDefaultAIYetConnectAnAIModelWithYou8mns', "You have no default AI yet: connect an AI model with your own key and it becomes your default") }); } }
    // Model Arena (apps/7694832.js): a post that references @AIReview or @AIConsensus asks the AI apps beside it to review or to
    // sum up. The version whose answer it replies to is not asked for that (it would review itself) unless its app is
    // referenced; with no AI app beside the command, the member's Default AI is asked
    if (all.some(a => (a.asks === 'review' || a.asks === 'consensus') && refs.includes(a.id))) {
      for (const v of named) if (replied.includes(N(v.id))) { const set = want.get(N(v.app)); if (set) { set.delete(String(v.name)); if (!set.size) want.delete(N(v.app)); } }
      replied.length = 0;
      if (!want.size) { const d = await features.defaultOf(me).catch(() => null); if (d) add(d.app.id, d.model || LATEST); }
    }
    // Custom Agents (apps/7694826.js): a post that references an agent of its writer's, or replies to an answer written as one, is
    // answered by the agent's model, as the agent: told what it is for, the context that names it, and its notebook
    let agentAsked = null, agentNamed = false;
    { const ag0 = await agents.asked(me, post.id, refs, await wholesOf([post.id])).catch(e => { log('[ai] the agents of member ' + me.id + ' could not be read: ' + String(e && e.message).slice(0, 160)); return null; });
      const ag = ag0 && (followUps || refs.includes(ag0.id)) ? ag0 : null;      // (a reply to an agent's answer is a follow-up too)
      agentNamed = !!ag;
      if (ag) { const d = await agentDoer(me, ag).catch(() => null);
        // a reply to an answer written as the agent is the agent's to answer: the version that wrote that answer is not asked beside it
        if (!refs.includes(ag.id) || replied.length) { for (const v of named) if (replied.includes(N(v.id))) { const set = want.get(N(v.app)); if (set) { set.delete(String(v.name)); if (!set.size) want.delete(N(v.app)); } } replied.length = 0; }
        if (d) { add(d.app.id, d.model || LATEST); agentAsked = { agent: ag, app: d.app.id, model: d.model || '' }; last.set(me.id + ':' + ag.id, { ok: true, at: Date.now(), post: p.hashtag }); }
        else last.set(me.id + ':' + ag.id, { ok: false, at: Date.now(), error: Sx('SayHasNoModelToAnswerWithConnectAnAIModelWithYo8qdr', "@{} has no model to answer with: connect an AI model with your own key first", ag.handle) }); } }
    // A command with no AI beside it: the writer's Default AI answers, as if the note had named it. By everything the note
    // references and answers: one that names or answers an AI, or an agent, is theirs, and a command an edit adds to such a
    // note asks nobody a second time
    if (!want.size && !agentNamed && !above && commands.alone(all, every) && refs.some(id => all.some(a => a.command && a.id === id))) {
      const others = [...every, ...replied].filter(id => !all.some(a => a.id === id));
      const theirs = (await writersOf(others, all)).length > 0 || (agentsOut ? (await agentsOut.agentsAmong(me, others).catch(() => [])).length > 0 : false) || (!!only && !!(await agents.asked(me, post.id, every, await wholesOf([post.id])).catch(() => null)));
      const d = theirs ? null : await features.defaultOf(me).catch(() => null); if (d) add(d.app.id, d.model || LATEST); }
    // Shared keys: a post that names a workspace of its writer's is answered with the connections shared with that
    // workspace, for the apps they cover; with the writer's own for the rest
    const spaces = await spacesFor(me, p.id); if (agentAsked) for (const t of agentAsked.agent.teams || []) if (!spaces.some(w => w.id === t.id)) spaces.push(t);      // (an agent others share: the teams it is shared with are named with it)
    const shared = await sharedFor(me, spaces), heldX = async appId => shared.get(N(appId)) || held(q, me, appId);
    if (me.viaKey || me.viaLoop) for (const [k, c] of shared) if (c.shared.owner.id !== me.id) shared.delete(k);      // somebody else's key answers what a person wrote signed in on the site: never a loop, an agent or an API key of theirs
    // The writers of the posts this one replies to (replies.js). A version its app lists today is asked already, as
    // `named` has it; its model is kept here so that where the member's key can no longer use it the app still answers.
    // A version its app lists no more is answered by its app, and so is a model that only makes pictures or video: the app reads
    // the reply first, with what was made in front of it, and makes another only where the reply asks for one (else "Thanks"
    // under a video makes a new video). And where the member has not connected that AI's app, they are told so as the post is
    // published (`held`), never left with nothing.
    const unasked = [], again = new Map(), answered = new Set();
    {
      // (should the ledger not be read here, the reply is asked as it was before this: whoever `named` has is asked)
      const wrote = replied.length ? replying.plans(replied, await writersOf(replied, all).catch(e => { log('[ai] who wrote the posts #' + p.hashtag + ' replies to could not be read: ' + String(e && e.message || e).slice(0, 160)); return []; })) : [];
      const reached = new Set(), missed = [];
      for (const w of wrote) {
        const app = all.find(a => a.id === w.app);
        if (!app || !app.service) continue;
        if (!(await heldX(app.id))) { missed.push({ w, app }); continue; }
        reached.add(w.id); answered.add(app.id);
        if (w.how === 'version') { if (!again.has(app.id)) again.set(app.id, new Set()); again.get(app.id).add(w.model); }
        else if (w.how !== 'make' || !all.some(a => a.makes && refs.includes(a.id))) add(app.id, LATEST);      // (a reply that asks every agent of a kind for one is answered by them)
      }
      // a writer none of whose apps the member has connected: said once, by the app to connect
      for (const { w, app } of missed) if (!reached.has(w.id) && !unasked.some(x => x.handle === w.handle)) unasked.push({ handle: w.handle, why: Sx('SayConnectWithYourOwnKeyAndItAnswersYourReply9kzz', "connect {} with your own key and it answers your reply", app.name) });
    }
    const out0 = list => { if (unasked.length) list.held = unasked; return list; };      // what is handed back says who could not be asked, whoever else was
    // @AllPhotoAgents and @AllVideoAgents: every connected app that makes pictures (or video) makes one from the post
    const makers = [];
    for (const kind of ['image', 'video']) {
      const agent = all.find(a => a.makes === kind && refs.includes(a.id)); if (!agent) continue;
      let any = false;
      for (const a of all) if (a.service && (kind === 'video' ? a.service.films : a.service.draws)) { const h = await heldX(a.id); if (h) { makers.push({ app: a, h, kind, agent }); any = true; } }
      last.set(me.id + ':' + agent.id, any ? { ok: true, at: Date.now(), post: p.hashtag } : { ok: false, at: Date.now(), error: kind === 'video' ? Sx('SayNoneOfTheAIModelsYouHaveConnectedMakesVideo7h51', "None of the AI models you have connected makes video") : Sx('SayNoneOfTheAIModelsYouHaveConnectedMakesPictur5r8e', "None of the AI models you have connected makes pictures") });
    }
    const ready = [];
    for (const [appId, asks] of want) {
      const app = all.find(a => a.id === appId), h = app && app.service ? await heldX(appId) : null;
      if (!h) continue;
      const can = await offered(me, app, h.key), list = new Set();
      for (const m of asks) {
        if (m === LATEST) list.add(await latest(me, app, h));
        else if (m === EACH) { const vs = (await versions(app)).map(v => v.model).filter(x => !can || has(can, x)); (vs.length ? vs : [await latest(me, app, h)]).forEach(x => list.add(x)); }
        else if (can && !has(can, m) && again.has(appId) && again.get(appId).has(m)) list.add(await latest(me, app, h));      // the version that wrote the post replied to is no longer the key's to use: its app answers the reply
        else if (can && !has(can, m)) last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: Sx('SayYourKeyCannotUseSoItWasNotAsked6895', "Your {} key cannot use {}, so it was not asked", app.service.who, m) });
        else list.add(m);
      }
      // an app referenced by its own user may be stood in for by another when it cannot answer (@AIFallback), and so may the
      // version a reply is to, so that a conversation goes on; an exact version a note names, and everyone asked at once, may not
      for (const model of list) ready.push({ app, h: { key: h.key, model, conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) }, direct: list.size === 1 && ((refs.includes(app.id) && asks.has(LATEST)) || answered.has(app.id)) });
    }
    // @AITeam: the posts this one leads to are its parts (teamRun). In a post that leads nowhere it is one model, chosen as @Auto chooses.
    const boxApp = all.find(a => a.sandbox && refs.includes(a.id));      // @CodeSandbox: the answer may run code in its maker's own sandbox
    const teamApp = all.find(a => a.team && refs.includes(a.id)), parts = teamApp ? await teamParts(me, p) : [];
    // @Auto: one model answers, chosen by fixed rules (apps/5705432.js). The sandbox referenced alone, with no AI app, team, workflow
    // or picture beside it, is the same: one model that can run code, chosen as @Auto chooses.
    const auto = all.find(a => a.auto && refs.includes(a.id)) || (teamApp && !parts.length && !ready.length ? teamApp : undefined)
      || (boxApp && !ready.length && !makers.length && !teamApp && !(flowApp && (refs.includes(flowApp.id) || above)) ? boxApp : undefined);
    if (ready.length > 1 || (auto && ready.length)) for (const r of ready) r.direct = false;      // apps asked together are each asked for their own answer: none of them is stood in for
    if (!ready.length && !makers.length && !auto && !(teamApp && parts.length) && !(flowApp && (refs.includes(flowApp.id) || above))) return out0([]);
    // the limits the answer must keep: every restriction on the post that asked, written as the post writes it
    const m = await marks(), keep = await keepOf(p.id, m);
    if (keep === null) {     // a limit this code cannot write again is not dropped: nothing is answered rather than more than the post allows
      for (const r of [...ready, ...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: Sx('SayThisNoteCarriesALimitAnAnswerCouldNotKeepSoN0enb', "This note carries a limit an answer could not keep, so nothing was asked") });
      return [];
    }
    // Guardrails (guard.js): a post that holds a word its writer never sends is sent to no AI. Said at once to whoever
    // published it (the page shows `stopped`), noted at the post, and nothing is spent. The posts it answers and leads
    // to are checked when each answer is prepared.
    const g = await guardOf(me, spaces);
    { const names = await pub.lookup(q, [p.body], []), word = g.set.never.length ? guardRules.holds(pub.named(String(p.body || ''), names), g.set.never) : '';
      if (word) {
        const stopped = [...ready, ...makers, ...(auto ? [{ app: auto, h: { model: '' } }] : [])];
        for (const r of stopped) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: harness.neverSays(r.app.service ? r.app.service.who : r.app.name, word, g.field('never')), guard: true });
        for (const r of stopped.slice(0, 6)) await failedAt(site, me, p.id, r.app.id, (r.h && r.h.model) || '', g.born('never'));
        log('[ai] nothing was asked for #' + p.hashtag + ': it holds a word member ' + me.id + ' never sends to an AI');
        const out = []; out.batched = []; out.stopped = { field: g.field('never'), word };
        return out;
      } }
    /* The harness. The member's budgets come first: once one is spent nothing is asked, or, where they chose so, the
       lowest cost model answers alone. Then @Auto: the rules choose one model among every version the member's keys can
       use. What is decided here is handed to the answer, which says it on its own post. */
    const set = await harnessOf(me, p.id), f = await fields(), b = await budgetOf(me, f, set);      // (what the note says of a setting itself holds over their own)
    // What the member chose for every post of theirs (harness.js)
    if (!opts.again) {
      // a value a command of the note cannot be read by ("@MaxCost ten cents"): nobody is asked, rather than asked without it
      { const unread = (await askedBy(p.id)).unread; if (unread.length) { for (const u of unread) unasked.push({ handle: u.handle, why: commands.unreadSays(u) });
        log('[ai] nothing was asked for #' + p.hashtag + ': the value of @' + unread[0].handle + ' could not be read'); return out0([]); } }
      // @AIAskedBy and @AIQuietHours: a post written by a loop, through a key or by an agent asks nothing where its member
      // chose so, or inside the hours they keep quiet. Said on each app it names, and noted at the post like any rule of theirs.
      const no = harness.mayAsk(set, me);
      if (no) {
        const field = (await titles([no]))[no] || '', why = no === harness.BORN.quiet ? harness.quietSays(field, (harness.quietOf(set.quiet) || {}).says) : harness.askedBySays(field, !!me.viaLoop);
        const stopped = [...ready, ...makers, ...(auto ? [{ app: auto, h: { model: '' } }] : []), ...(teamApp && parts.length ? [{ app: teamApp, h: { model: '' } }] : []), ...(flowApp && (refs.includes(flowApp.id) || above) ? [{ app: flowApp, h: { model: '' } }] : [])];
        for (const r of stopped) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: why, guard: true });
        for (const r of stopped.slice(0, 6)) await failedAt(site, me, p.id, r.app.id, (r.h && r.h.model) || '', no);
        log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' chose that a post written this way, or at this hour, asks no AI app');
        return [];
      }
      // @AIMedia: no video, or neither picture nor video, is made, whatever the post references. Whoever published is told.
      if (set.media !== 'all' && makers.length) {
        const field = (await titles([harness.BORN.media]))[harness.BORN.media] || '';
        for (let i = makers.length - 1; i >= 0; i--) { const k = makers[i]; if (k.kind !== 'video' && set.media !== 'none') continue;
          makers.splice(i, 1); const who = k.agent || k.app; last.set(me.id + ':' + who.id, { ok: false, at: Date.now(), error: harness.mediaSays(field, k.kind === 'video'), guard: true });
          if (!unasked.some(x => x.handle === who.handle)) unasked.push({ handle: who.handle, why: harness.mediaSays(field, k.kind === 'video') }); }
      }
      // @AIMaxModels: the most models one post is answered by. The best scored among those it asks answer (the score All
      // Models gives each version); the rest are not asked, and whoever published is told how many were.
      if (set.maxModels && ready.length > set.maxModels) {
        const scores = new Map(); try { for (const c of await candidates(me, f, new Set(), shared)) scores.set(c.the.id + ':' + c.h.model, c.score === undefined ? null : c.score); } catch (e) { /* unscored: the order they were asked in */ }
        const cut = harness.most(ready, set.maxModels, r => scores.has(r.app.id + ':' + r.h.model) ? scores.get(r.app.id + ':' + r.h.model) : null), of = ready.length;
        ready.length = 0; ready.push(...cut.kept);
        const field = (await titles([harness.BORN.maxModels]))[harness.BORN.maxModels] || '', f0 = (await idsOf(q, [harness.BORN.maxModels]))[harness.BORN.maxModels], [u] = f0 ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [f0]) : [];
        unasked.push({ handle: u ? u.handle : 'AIMaxModels', why: harness.mostSays(field, cut.kept.length, of, !!set.inNote.maxModels) });
        log('[ai] #' + p.hashtag + ' asks ' + of + ' models and ' + cut.kept.length + ' answer: the most member ' + me.id + ' chose for one post');
      }
      if (!ready.length && !makers.length && !auto && !(teamApp && parts.length) && !(flowApp && (refs.includes(flowApp.id) || above))) return out0([]);
    }
    if (b.state === 'spent' && set.over === 'stop') {
      for (const r of [...ready, ...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: await spentSays(b), budget: true });
      log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has spent their AI budget for ' + (b.which === 'day' ? '24 hours' : b.which === 'week' ? '7 days' : '30 days'));
      return [];
    }
    const may = opts.again && !opts.hand ? () => true : turnOf(me);        // this post's turn among its writer's questions of the hour: one, whatever it sets off (asked again after a restart, it is the question it was)
    let tree = null;
    const shape = async () => {
      const them = await readers.everyone({ id: p.id }); tree = await treeOf(me, p, them);
      const names = await pub.lookup(q, [p.body], []), files = [...(await filesOf(p.id)).slice(0, 12), ...tree.files];
      const over = await talkOver(me, p, them), heard = talks.fit(over.notes);
      const through = acts && !me.viaKey && !me.viaLoop ? (await acts.named(me, p.id).catch(() => [])).length > 0 : false;
      const text = pub.named(String(p.body || ''), names).trim(), told = await toldFor(site, me, p, text, g, 0, [...over.ids, ...tree.ids]);      // what it will be told is part of what it costs
      const s = shapeOf(me, text, { tree, files: [...over.notes.flatMap(n => n.files), ...files], thread: over.depth, through, extra: Math.min(told.chars, 60000) + heard.chars, asks: await askedBy(p.id) });
      if (boxApp) s.need.code = true;                         // the post asks for the sandbox: kept to the models that can run code, where one can
      return s;
    };
    // Asked again (askAgain): only an answer of its own to this post was noted as one to ask again. A post that sets off a
    // workflow, a team or a ranking has none, and none of those is started a second time; nor is a picture or a video made again,
    // unless its member asks for it (askOnceMore), and then only one that did not come.
    if (opts.again && ((flowApp && (refs.includes(flowApp.id) || above)) || (teamApp && parts.length) || (ranksNamed && !me.viaKey && !me.viaLoop))) return out0([]);
    if (opts.again) for (const r of makers.splice(0)) { const lost = opts.hand ? opts.again.filter(a => N(a.app) === r.app.id).map(a => cutModel(a.model)) : [], list = lost.length ? await mediaOf(r.app, r.kind) : []; if (lost.some(x => !x || x === '-' || list.some(v => cutModel(v.model) === x))) makers.push(r); }
    // a workflow: the post itself is one (it references @AIWorkflow and leads to its steps), or it replies to one of its writer's
    { const isFlow = flowApp && refs.includes(flowApp.id), w = isFlow ? p : above, steps = w ? await teamParts(me, w, p) : [];
      if (w && steps.length && b.state !== 'spent') {
        if (!may()) { last.set(me.id + ':' + flowApp.id, { ok: false, at: Date.now(), error: manySays() }); return []; }
        last.set(me.id + ':' + flowApp.id, { ok: true, at: Date.now(), post: p.hashtag });
        const wSpaces = w === p ? spaces : await spacesFor(me, w.id), wShared = w === p ? shared : (me.viaKey || me.viaLoop ? new Map() : await sharedFor(me, wSpaces));
        flowRun(site, me, w, p, { m, set, f, steps, flowApp, spaces: wSpaces, shared: wShared, code: !!boxApp || await namesBox(w.id), may }).catch(e => log('[ai] the workflow #' + w.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)));
        const out = [flowApp.handle]; out.batched = []; return out;
      } }
    if (flowApp && refs.includes(flowApp.id) && !ready.length && !auto && !(teamApp && parts.length)) { last.set(me.id + ':' + flowApp.id, { ok: false, at: Date.now(), error: harness.flowNoneSays(flowApp.handle) }); return []; }      // a workflow with no steps does nothing, and says why
    if (teamApp && parts.length && b.state !== 'spent') {    // a team: its parts are answered, then the post itself with them in view. Whoever published does not wait
      if (!may()) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: manySays() }); return []; }
      last.set(me.id + ':' + teamApp.id, { ok: true, at: Date.now(), post: p.hashtag });
      teamRun(site, me, p, { m, keep, set, f, parts, leads: ready.slice(0, 2), teamApp, spaces, shared, code: !!boxApp, may }).catch(e => { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] the team for #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
      const out = [teamApp.handle]; out.batched = []; return out;
    }
    if (b.state === 'spent') {                               // spent, and they chose to go on with the lowest cost model: it answers alone, and no picture or video is made
      const s = await shape(), r0 = route.choose(await candidates(me, f, new Set(), shared), { policy: 'lowest', weight: s.w.weight, need: s.need, est: s.est, cap: set.answer }), r = r0 && r0.pick ? r0 : null;
      const told = await spentSays(b);
      for (const x of [...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + x.app.id, r && x.app.auto ? { ok: true, at: Date.now(), post: p.hashtag } : { ok: false, at: Date.now(), error: told, budget: true });
      for (const x of ready) if (!r) last.set(me.id + ':' + x.app.id, { ok: false, at: Date.now(), error: told, budget: true });
      ready.length = 0; makers.length = 0;
      if (r) ready.push({ app: r.pick.the, h: r.pick.h, via: { over: { b, name: r.pick.name } }, direct: true, policy: 'lowest' });      // and where that one cannot answer, the next lowest cost does (@AIFallback)
    } else if (auto) {
      const s = await shape(), mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(p.hashtag)) : null;      // My Picks: the answers this member picked as best, for posts of this kind where there are any
      const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
      if (!r) last.set(me.id + ':' + auto.id, { ok: false, at: Date.now(), error: harness.noneSays(auto.handle) });
      else if (!r.pick) {      // every model would cost more than the member allows for one answer (@AIBudgetAnswer)
        last.set(me.id + ':' + auto.id, { ok: false, at: Date.now(), error: harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || ''), guard: true });
        if (!opts.again || opts.hand) await failedAt(site, me, p.id, auto.id, '', harness.BORN.answerCap);      // (asked again, what is left is noted once, by askAgain)
      } else {
        last.set(me.id + ':' + auto.id, { ok: true, at: Date.now(), post: p.hashtag });
        const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]], via = { auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label) }, same = ready.find(x => x.app.id === r.pick.app && x.h.model === r.pick.h.model);
        if (same) { same.via = via; same.direct = true; } else ready.push({ app: r.pick.the, h: r.pick.h, via, direct: true });
        if (!opts.again) log('[ai] @' + auto.handle + ' chose ' + r.pick.name + ' for #' + p.hashtag + ' (' + r.policy + ', ' + s.w.weight + ', ' + r.within + ' of ' + r.among + '), asked by member ' + me.id);
      }
    }
    if (!ready.length && !makers.length) return out0([]);
    // @Batch: a post that can wait is sent to the batch service of each maker that has one, for less, and answered when the
    // batch comes back (batchLook). An app whose maker has none is asked now, as always. @AIPreferBatch: where the member
    // chose so, what a loop of theirs asks at each run goes through a batch as if the loop referenced @Batch. Not a loop that
    // emails its answer (@EmailAnswer): its email is sent as the run ends.
    const batchLoop = !!(set.batchLoops && me.viaLoop && !opts.again) && !refs.includes((await idsOf(q, ['emailanswer']).catch(() => ({}))).emailanswer || -1);
    const batchApp = all.find(a => a.batch && refs.includes(a.id)) || (batchLoop ? all.find(a => a.batch) : undefined), shares = batchApp ? await batchOf() : new Map(), batched = [];
    // @AIRanking (rank.js): a post that references it is answered in order: one model lists the things as users, every model
    // ranks those same users, and the one that listed sums up (rankRun). The reference is what asks, and nothing else does: no
    // word of the post is read for it. Not a limited post, one written through a key or a loop, one that waits in a batch, or
    // once a budget is spent: each of those is answered as any post is.
    const ranked = ranksNamed && ready.length > 0 && !keep.length && !me.viaKey && !me.viaLoop && !batchApp && b.state !== 'spent';
    if (batchApp) for (const r of ready) if (shares.has(r.app.id) && r.app.service.batch && !(r.via && r.via.over)) { r.via = { ...(r.via || {}), batch: shares.get(r.app.id) }; r.direct = false; batched.push(r.app.handle); }
    // @CodeSandbox: the post asks for the sandbox. Each app that answers it, the one that stands in for another included,
    // may run code where its maker has a sandbox (answerNow); one whose maker has none answers as always, and its answer
    // says so.
    if (boxApp) for (const r of ready) r.via = { ...(r.via || {}), code: true };
    // the model that answers as a custom agent is told so (answerNow): one of those asked, the agent's own
    if (agentAsked) { const r = ready.find(x => x.app.id === agentAsked.app && (!agentAsked.model || x.h.model === agentAsked.model)) || ready.find(x => x.app.id === agentAsked.app); if (r) r.via = { ...(r.via || {}), agent: agentAsked.agent }; }
    const together = new Set(ready.map(r => r.app.id));          // the apps this post is asked of: none of them stands in for another
    if (ranked) {
      if (!may()) { for (const x of [{ app: rankApp }, ...ready]) last.set(me.id + ':' + x.app.id, { ok: false, at: Date.now(), error: manySays() }); log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has asked 60 questions within the hour'); }
      else {
        // the AI app or the model the post names itself, first in its own order: it goes first
        const order = await q(`SELECT user_in, min(num) AS at FROM mench.links WHERE post_in = $1 AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL GROUP BY 1 ORDER BY 2 NULLS LAST, 1`, [p.id, [...new Set([...ready.map(r => r.app.id), ...named.map(v => N(v.id))])]]);
        let firstNamed = null;
        for (const o of order) { const id = N(o.user_in), v = named.find(x => N(x.id) === id); firstNamed = (v ? ready.find(r => r.app.id === N(v.app) && r.h.model === String(v.name)) : ready.find(r => r.app.id === id)) || null; if (firstNamed) break; }
        last.set(me.id + ':' + rankApp.id, { ok: true, at: Date.now(), post: p.hashtag });
        rankRun(site, me, p, { m, keep, set, f, ready, firstNamed, tree, together, shared, turn: may })
          .catch(e => { last.set(me.id + ':' + rankApp.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] the ranking of #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
      }
    }
    // asked again: of those this post asks, only the ones a restart cut off, each as it was asked then (the same app and
    // model; what @Auto chose then is what its rules choose now). One that is no longer among them is not asked.
    if (opts.again) { const cut = new Set(opts.again.map(a => N(a.app) + ':' + cutModel(a.model))), these = ready.filter(r => cut.has(r.app.id + ':' + cutModel(r.h.model)) || (r.via && r.via.auto && auto && opts.again.some(a => N(a.app) === auto.id)));
      ready.length = 0; for (const r of these) ready.push({ ...r, via: { ...(r.via || {}), again: !opts.hand } }); }
    if (!ranked && (ready.length || makers.length) && !may()) log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has asked 60 questions within the hour');
    let went = 0;
    for (const r of ranked ? [] : ready) {
      if (!may()) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: manySays() }); continue; }
      { const no = await sharedStop(r.h, f); if (no) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: no, budget: true }); await failedAt(site, me, p.id, r.app.id, r.h.model, harness.BORN.spent); continue; } }
      went++;
      answer(site, me, p, r.app, r.h, { m, keep, tree, via: { ...(r.via || {}), fallback: set.fallback && !!r.direct, policy: r.policy || set.policy, together } }).catch(e => { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] answering #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
    }
    for (const r of makers) {
      { const no = await sharedStop(r.h, f); if (no) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: no, budget: true }); continue; } }
      if (!may()) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: manySays() }); continue; }
      make(site, me, p, r.app, r.h, r.kind, { m, keep, agent: r.agent }).catch(e => { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: r.kind === 'video' ? Sx('SayTheVideoCouldNotBeWritten', "The video could not be written") : Sx('SayThePictureCouldNotBeWritten', "The picture could not be written") }); log('[ai] making a ' + r.kind + ' for #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
    }
    const out = [...new Set([...(ranked ? [rankApp.handle] : []), ...[...ready, ...makers].map(r => r.app.handle)])];
    out.batched = [...new Set(batched)];                    // those of them whose answer comes when its batch does
    if (opts.again) { out.again = ready.map(r => r.app.id + ':' + cutModel(r.h.model)); out.went = went; }      // which of the answers cut off were taken up (asked again, or noted here with what kept them from it), and how many were asked
    return out0(out);
  }

  // What an answer took, kept on the ledger by the answer itself: its lead post references the user that stands for each
  // measure, with the number after it, as any post may ("@InputTokens 1300"). The cost is worked out at the list price of
  // the version that wrote it, where the ledger prices that version (@InputPrice, @OutputPrice: dollars a million tokens,
  // as the value of the link that lists the version), and logged to the cost user of the currency those prices are in:
  // the user listed both under @AIUsage and under that currency. All of these are users and links on the ledger (registry.js).
  // Pictures and video are measured the same way (@ImagesMade, @VideoSeconds) and priced from @ImagePrice (a picture) and
  // @VideoPrice (a second), or by the token for a picture model priced that way; their cost is added to the answer's.
  const FIELD = { input: 'inputtokens', output: 'outputtokens', app: 'aiusage', inPrice: 'inputprice', outPrice: 'outputprice', perToken: 'characterspertoken', image: 'imagesmade', video: 'videoseconds', imgPrice: 'imageprice', vidPrice: 'videoprice', search: 'websearches', searchPrice: 'websearchprice', usd: 'usdollars', time: harness.BORN.seconds, rounds: harness.BORN.rounds,
    cached: 'cachedinputtokens', wrote: 'cachewritetokens', cachedPrice: 'cachedinputprice', writePrice: 'cachewriteprice',
    auto: harness.BORN.auto, batch: harness.BORN.batch, team: harness.BORN.team, flow: harness.BORN.flow, runs: harness.BORN.runs, sandbox: harness.BORN.sandbox, rank: harness.BORN.rank, things: harness.BORN.things, fell: harness.BORN.fallback, dayCap: harness.BORN.day, weekCap: harness.BORN.week, monthCap: harness.BORN.month, overCap: harness.BORN.spent, appCap: harness.BORN.appBudget, modelCap: harness.BORN.modelBudget }, CURRENCIES = 26661;      // @PaymentCurrency lists the currencies
  // the sources an answer is measured by and says of itself: they are the platform's to reference, not an AI's in its own words
  const measured = f => [f.rank, f.things, f.input, f.output, f.cached, f.wrote, f.inPrice, f.outPrice, f.cachedPrice, f.writePrice, f.image, f.video, f.imgPrice, f.vidPrice, f.auto, f.batch, f.team, f.flow, f.runs, f.sandbox, f.fell, f.dayCap, f.weekCap, f.monthCap, f.overCap, f.appCap, f.modelCap, f.time, f.rounds, f.search, ...f.costs].filter(Boolean).map(x => N(x.id));
  async function fields() {
    // found by the handles they were born with, so each can be renamed on the ledger
    const ids = await idsOf(q, Object.values(FIELD)), rows = await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1)`, [Object.values(ids)]);
    const of = h => rows.find(x => N(x.id) === ids[h]) || null;
    const f = { costs: [] }; for (const k of Object.keys(FIELD)) f[k] = of(FIELD[k]);
    // every cost user, with its currency: a user under @AIUsage that a currency lists as well
    if (f.app) f.costs = (await q(`SELECT u.id, u.handle, u.name, c.id AS cid, c.handle AS chandle, c.name AS cname, coalesce(c.cover, '') AS ccover FROM mench.links a JOIN mench.users u ON u.id = a.user_out
        JOIN mench.links b ON b.user_out = u.id AND b.type = $2 AND b.post_in IS NULL AND b.post_out IS NULL JOIN mench.users c ON c.id = b.user_in
        JOIN mench.links pc ON pc.user_out = c.id AND pc.user_in = $3 AND pc.type = $2 AND pc.post_in IS NULL AND pc.post_out IS NULL
        WHERE a.user_in = $1 AND a.type = $2 AND a.post_in IS NULL AND a.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('a')}`, [f.app.id, INCLUDE, CURRENCIES]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, currency: { id: N(r.cid), handle: r.chandle, name: r.cname, cover: r.ccover } }));
    return f;
  }
  // What a version or a media model costs, from the price lists that list it: { input, output } dollars a million tokens,
  // { each } a picture, { second } a second of video, and the one currency all of those lists are under. Null when unpriced.
  async function priceOf(f, userId) {
    const lists = [['input', f.inPrice], ['output', f.outPrice], ['cached', f.cachedPrice], ['wrote', f.writePrice], ['each', f.imgPrice], ['second', f.vidPrice]].filter(x => x[1]);
    if (!lists.length || !userId) return null;
    const rows = await q(`SELECT user_in, value FROM mench.links WHERE user_in = ANY($1) AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC`, [lists.map(x => x[1].id), userId, INCLUDE]);
    const at = id => { const r = rows.find(x => N(x.user_in) === N(id)), v = r ? Number(String(r.value || '').replace(/[$,\s]/g, '')) : NaN; return Number.isFinite(v) && v >= 0 ? v : null; };
    const p = {}, from = [];
    for (const [k, u] of lists) { const v = at(u.id); if (v !== null) { p[k] = v; from.push(N(u.id)); } }
    const tokenLists = [f.inPrice, f.outPrice, f.cachedPrice, f.writePrice].filter(Boolean).map(x => N(x.id));
    if (p.input === undefined || p.output === undefined) { from.splice(0, from.length, ...from.filter(id => !tokenLists.includes(id))); delete p.input; delete p.output; delete p.cached; delete p.wrote; }      // tokens are priced both ways or not at all, and the cache's prices only beside them
    if (!from.length) return null;
    const cur = await q(`SELECT l.user_out AS list, l.user_in AS currency FROM mench.links l JOIN mench.links pc ON pc.user_out = l.user_in AND pc.user_in = $2 AND pc.type = $3 AND pc.post_in IS NULL AND pc.post_out IS NULL
      WHERE l.user_out = ANY($1) AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL`, [from, CURRENCIES, INCLUDE]);
    const sets = from.map(id => cur.filter(c => N(c.list) === id).map(c => N(c.currency))), both = sets[0].filter(c => sets.every(x => x.includes(c)));
    return both.length === 1 ? { ...p, currency: both[0] } : null;      // priced in one known currency, or not costed at all
  }
  // what one part of an answer cost: its tokens, or its pictures, or its seconds of video. Null when its price is not known.
  // the price of one web search, in the currency of the list that names it (US dollars): the value of that link on the ledger
  async function searchPrice(f) {
    if (!f.searchPrice || !f.usd) return null;
    const [l] = await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id + 0 DESC LIMIT 1`, [f.usd.id, f.searchPrice.id, INCLUDE]);
    const v = l ? Number(String(l.value || '').replace(/[$,\s]/g, '')) : NaN;
    return Number.isFinite(v) && v >= 0 ? { search: v, currency: N(f.usd.id) } : null;
  }
  function costOf(p, u) {
    if (!p || !u) return null;
    const tokens = u.input !== undefined || u.output !== undefined;
    let c = 0;
    if (tokens) {
      if (p.input === undefined) return null;
      // what was read from the maker's cache, and what was written to it, are part of the input and priced by their own
      // lists (@CachedInputPrice, @CacheWritePrice); a version those lists do not hold pays the input price for them
      const all = N(u.input || 0), cached = Math.min(N(u.cached || 0), all), wrote = Math.min(N(u.wrote || 0), all - cached);
      c += ((all - cached - wrote) * p.input + cached * (p.cached === undefined ? p.input : p.cached) + wrote * (p.wrote === undefined ? p.input : p.wrote) + N(u.output || 0) * p.output) / 1e6;
    }
    if (u.images && !tokens) { if (p.each === undefined) return null; c += u.images * p.each; }
    if (u.seconds) { if (p.second === undefined) return null; c += u.seconds * p.second; }
    if (u.searches) { if (p.search === undefined) return null; c += u.searches * p.search; }
    return c;
  }
  const amount = x => { const s = (Math.round(x * 1e6) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''); return s || '0'; };
  // the lines an answer ends with: what it took (tokens, pictures, seconds of video) and, for each currency its parts are
  // priced in, what that cost: one total per answer, text and media together
  function tally(f, text, media) {
    const out = [], images = media.filter(x => x.kind === 'image').length, seconds = Math.round(media.filter(x => x.kind === 'video').reduce((t, x) => t + x.use.seconds, 0) * 10) / 10;
    if (text.used && f.input && f.output) out.push('@' + f.input.handle + ' ' + text.used.input, '@' + f.output.handle + ' ' + text.used.output);
    if (text.used && text.used.cached && f.cached) out.push('@' + f.cached.handle + ' ' + text.used.cached);
    if (text.used && text.used.wrote && f.wrote) out.push('@' + f.wrote.handle + ' ' + text.used.wrote);
    if (images && f.image) out.push('@' + f.image.handle + ' ' + images);
    if (seconds && f.video) out.push('@' + f.video.handle + ' ' + seconds);
    const searches = media.filter(x => x.kind === 'search').reduce((t, x) => t + x.use.searches, 0);
    if (searches && f.search) out.push('@' + f.search.handle + ' ' + searches);
    const sums = new Map(), add = (p, use) => { const c = costOf(p, use); if (c !== null) sums.set(p.currency, (sums.get(p.currency) || 0) + c); };
    // a service that says what it charged for the answer is taken at its word, in US dollars (@OpenRouter); any other is priced from the ledger's lists
    if (text.used && text.used.cost !== undefined && f.usd) sums.set(N(f.usd.id), (sums.get(N(f.usd.id)) || 0) + text.used.cost);
    else if (text.used) add(text.price, text.used);
    for (const x of media) add(x.price, x.use);
    for (const [currency, c] of sums) { const to = f.costs.find(x => x.currency.id === currency); if (to) out.push('@' + to.handle + ' ' + amount(c)); }
    return out;
  }

  // A member's own usage: every answer their keys paid for, by app, by version and by month, read back from the ledger:
  // the answers that name them as the one who asked, and what each references under @InputTokens, @OutputTokens and a cost user.
  // `range`: { from, to, tz } (ranges.js). The answers written from one instant up to another, either left open, and the
  // time zone whose days and months they are counted by. Without one: everything, by the days of UTC.
  async function spent(me, range = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const f = await fields(), all = await apps(), zero = () => ({ answers: 0, input: 0, output: 0, cached: 0, images: 0, seconds: 0, took: 0, timed: 0, priced: 0, cost: {} });
    if (!f.input || !f.output) return { ok: true, apps: [], months: [], days: [], total: zero(), currencies: [] };
    const rows = await q(`WITH versions AS (SELECT lu.user_out AS id, lv.user_in AS app FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out AND ${BORN('v')} LIKE '%versions'
          JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $4 AND lu.post_in IS NULL AND lu.post_out IS NULL
          WHERE lv.user_in = ANY($5) AND lv.type = $4 AND lv.post_in IS NULL AND lv.post_out IS NULL)
      SELECT a.creator AS version, (SELECT app FROM versions WHERE id = a.creator LIMIT 1) AS app, to_char((c.time AT TIME ZONE $6)::date, 'YYYY-MM-DD') AS day, l.user_in AS field, count(*)::int AS n,
        sum(CASE WHEN l.value ~ '^[0-9]+(\.[0-9]+)?$' THEN l.value::numeric ELSE 0 END)::float8 AS total
      FROM mench.links k JOIN mench.posts a ON a.id = k.post_in JOIN mench.chains c ON c.id = a.id
        JOIN mench.links l ON l.post_in = a.id AND l.user_in = ANY($3) AND l.user_out IS NULL AND l.post_out IS NULL
      WHERE k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM versions)
        AND ($7::timestamptz IS NULL OR c.time >= $7) AND ($8::timestamptz IS NULL OR c.time < $8)
      GROUP BY 1, 2, 3, 4 ORDER BY 3 DESC`, [me.id, PAYS, [f.input.id, f.output.id, ...[f.image, f.video, f.cached, f.time].filter(Boolean).map(x => x.id), ...f.costs.map(c => c.id)], INCLUDE, all.map(a => a.id), range.tz || 'UTC', range.from || null, range.to || null]);
    const ids = [...new Set(rows.map(r => N(r.version)))];
    const who = ids.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [ids]) : [];
    const plus = (t, r) => {
      const field = N(r.field), c = f.costs.find(x => x.id === field);
      if (field === N(f.input.id)) { t.answers += r.n; t.input += r.total; } else if (field === N(f.output.id)) t.output += r.total;
      else if (f.cached && field === N(f.cached.id)) t.cached += r.total;      // of the input: what its maker read from its cache, at a lower price
      else if (f.time && field === N(f.time.id)) { t.took = Math.round((t.took + r.total) * 10) / 10; t.timed += r.n; }      // how long its answers took, and how many said so
      else if (f.image && field === N(f.image.id)) t.images += r.total; else if (f.video && field === N(f.video.id)) t.seconds = Math.round((t.seconds + r.total) * 10) / 10;
      else if (c) { t.priced += r.n; t.cost[c.handle] = Math.round(((t.cost[c.handle] || 0) + r.total) * 1e6) / 1e6; }
    };
    const byApp = new Map(), months = new Map(), days = new Map(), total = zero();
    for (const r of rows) {
      r.month = String(r.day).slice(0, 7);
      const v = who.find(x => N(x.id) === N(r.version)) || { id: r.version, handle: '', name: '' }, app = all.find(a => a.id === N(r.app)) || { id: 0, handle: '', name: 'Other', cover: '' };
      if (!byApp.has(app.id)) byApp.set(app.id, { handle: app.handle, name: app.name, cover: app.cover, ...zero(), versions: new Map() });
      const A = byApp.get(app.id); plus(A, r);
      if (!A.versions.has(N(v.id))) A.versions.set(N(v.id), { handle: v.handle, name: v.name || v.handle, cover: v.cover || '', ...zero() });
      plus(A.versions.get(N(v.id)), r);
      if (!months.has(r.month)) months.set(r.month, zero()); plus(months.get(r.month), r);
      if (!days.has(r.day)) days.set(r.day, zero()); plus(days.get(r.day), r);
      plus(total, r);
    }
    // what was paid for and came to nothing: in the total, and said by itself
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, lost = (await nothingBy(me, range)).reduce((t, x) => ({ n: t.n + 1, input: t.input + x.took.input, output: t.output + x.took.output, cost: t.cost + (x.took.cost || 0) }), { n: 0, input: 0, output: 0, cost: 0 });
    if (lost.cost && usd) total.cost[usd.handle] = Math.round(((total.cost[usd.handle] || 0) + lost.cost) * 1e6) / 1e6;
    const weight = x => Object.values(x.cost).reduce((s, n) => s + n, 0);
    return { ok: true, total, lost: { ...lost, cost: Math.round(lost.cost * 1e6) / 1e6 }, currencies: f.costs.filter(c => total.cost[c.handle] !== undefined).map(c => ({ cost: c.handle, name: c.name, currency: c.currency })),
      apps: [...byApp.values()].map(a => ({ ...a, versions: [...a.versions.values()].sort((x, y) => weight(y) - weight(x) || y.input - x.input) })).sort((x, y) => weight(y) - weight(x) || y.input - x.input),
      months: [...months.entries()].map(([month, m]) => ({ month, ...m })), days: [...days.entries()].slice(0, 370).map(([day, d]) => ({ day, ...d })) };
  }

  /* ---------- traces, and the answer its asker picks ----------
     A run is already posts and links: the answer, by the model that wrote it, with what it took, why it was chosen and
     what it was told on its own lines; an app that did not answer, a link of the hidden type @FailedAnswer at the post.
     These read them back for the member whose keys paid: each answer in a stretch of time, and how each model did. */
  // each answer a member's keys paid for, newest first, with what it says of itself; and the apps that did not answer
  async function traces(me, range = {}, most = 60) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const f = await fields(), all = await apps(), K = await brief.kinds().catch(() => ({})), B = harness.BORN, T = await idsOf(q, [B.failed, B.bestAnswer]);
    const empty = { answers: [], failed: [], models: [] };
    if (!f.input || !all.length) return empty;
    const rows = await q(`WITH versions AS (SELECT lu.user_out AS id, lv.user_in AS app FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out AND ${BORN('v')} LIKE '%versions'
          JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $3 AND lu.post_in IS NULL AND lu.post_out IS NULL
          WHERE lv.user_in = ANY($4) AND lv.type = $3 AND lv.post_in IS NULL AND lv.post_out IS NULL)
      SELECT a.id, a.hashtag, a.creator AS version, (SELECT app FROM versions WHERE id = a.creator LIMIT 1) AS app, c.time,
        (SELECT b.hashtag FROM mench.links r JOIN mench.posts b ON b.id = r.post_out WHERE r.post_in = a.id AND r.type = $7 AND r.user_in IS NULL AND r.user_out IS NULL ORDER BY r.id LIMIT 1) AS question
      FROM mench.links k JOIN mench.posts a ON a.id = k.post_in JOIN mench.chains c ON c.id = a.id
      WHERE k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM versions)
        AND ($5::timestamptz IS NULL OR c.time >= $5) AND ($6::timestamptz IS NULL OR c.time < $6)
      ORDER BY a.id DESC LIMIT ${Number(most) || 60}`, [me.id, PAYS, INCLUDE, all.map(a => a.id), range.from || null, range.to || null, REPLY]);
    const ids = rows.map(r => N(r.id)), who = ids.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [[...new Set(rows.map(r => N(r.version)))]]) : [];
    // what each says of itself: the values of its lines that name a measure, a choice of the harness, or a kind it was told
    const measures = { input: f.input, output: f.output, cached: f.cached, wrote: f.wrote, seconds: f.time, rounds: f.rounds, runs: f.runs, searches: f.search, images: f.image, auto: f.auto, fell: f.fell, batch: f.batch, over: f.overCap, team: f.team, flow: f.flow };
    const name = new Map(); for (const [k, u] of Object.entries(measures)) if (u) name.set(N(u.id), k);
    for (const [k, u] of Object.entries(K)) name.set(u.id, 'told:' + k);
    for (const c of f.costs) name.set(c.id, 'cost:' + c.handle);
    const lines = ids.length ? await q(`SELECT post_in, user_in, value FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL ORDER BY id`, [ids, [...name.keys()]]) : [];
    const best = new Set(ids.length && T[B.bestAnswer] ? (await q(`SELECT post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = ANY($3::bigint[]) AND post_in IS NULL AND user_out IS NULL`, [T[B.bestAnswer], me.id, ids])).map(r => N(r.post_out)) : []);
    const num = v => { const x = Number(String(v || '').replace(/[$,\s]/g, '')); return Number.isFinite(x) ? x : 0; };
    // who each was for, and who asked where it was somebody else with a key this member shares: the lines that say so
    const people = ids.length ? await q(`SELECT l.post_in, l.value, u.id, u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = ANY($1::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL AND l.value = ANY($2) ORDER BY l.id`, [ids, [BILLED, ASKED_SHARED]]) : [];
    const answers = rows.map(r => {
      const v = who.find(x => N(x.id) === N(r.version)) || {}, app = all.find(a => a.id === N(r.app)) || {}, out = { post: r.hashtag, question: r.question || '', at: r.time, version: { handle: v.handle || '', name: v.name || v.handle || '', cover: v.cover || '' }, app: app.handle || '', best: best.has(N(r.id)), cost: {}, told: {} };
      for (const l of lines) if (N(l.post_in) === N(r.id)) { const k = name.get(N(l.user_in)) || '';
        if (k.startsWith('cost:')) out.cost[k.slice(5)] = num(l.value); else if (k.startsWith('told:')) out.told[k.slice(5)] = String(l.value || ''); else if (['auto', 'fell', 'batch', 'over', 'team', 'flow'].includes(k)) out[k] = String(l.value || ''); else if (k) out[k] = num(l.value); }
      const mine = people.filter(x => N(x.post_in) === N(r.id)), asker = mine.find(x => x.value === ASKED_SHARED && N(x.id) !== me.id);
      out.billed = mine.filter(x => x.value === BILLED).map(x => ({ handle: x.handle, name: x.name || x.handle }));
      if (asker) out.asker = { handle: asker.handle, name: asker.name || asker.handle };
      return out;
    });
    // the apps that were asked and did not answer, in the same stretch of time
    const failed = T[B.failed] ? (await q(`SELECT p.hashtag, l.num AS app, l.value, c.time FROM mench.links l JOIN mench.posts p ON p.id = l.post_out JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.user_in = $2 AND l.post_in IS NULL AND l.user_out IS NULL AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4) ORDER BY l.id DESC LIMIT 200`, [T[B.failed], me.id, range.from || null, range.to || null]))
      .map(r => ({ question: r.hashtag, at: r.time, app: (all.find(a => a.id === N(r.app)) || {}).handle || '', appName: (all.find(a => a.id === N(r.app)) || {}).name || '', ...harness.stopRead(r.value) })) : [];
    return { answers, failed };
  }
  // a post whose answer was emailed to its asker (@AIAnswerEmail): once for a post, as far as this server remembers (the last 2,000)
  // is this the first answer an AI wrote this member to the note? Read from the ledger, so a restart between two answers sends no second email
  const firstToStand = async (me, asked, answer) => !(await q(`SELECT 1 FROM mench.links r JOIN mench.links k ON k.post_in = r.post_in AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($5)
    WHERE r.post_out = $1 AND r.type = $4 AND r.user_in IS NULL AND r.user_out IS NULL AND r.post_in < $2 LIMIT 1`, [N(asked), N(answer), me.id, REPLY, ASKS])).length;
  // @AIShowCost: the handles, as they are today, of the users an answer says what it took with (its counts and its costs),
  // for a member who chose not to be shown them on posts; nothing for everyone else
  async function hiddenCounts(me) {
    if (!me || (await harnessOf(me)).showCost) return undefined;
    const f = await fields();
    return [f.input, f.output, f.cached, f.wrote, f.time, f.rounds, f.runs, f.search, f.image, f.video, ...f.costs].filter(x => x && x.handle).map(x => String(x.handle).toLowerCase());
  }
  const RULE_STOPS = [guardRules.BORN.never, harness.BORN.answerCap, harness.BORN.spent, harness.BORN.askedBy, harness.BORN.quiet, agentRules.BORN.limit];      // a post one of its member's own rules stopped: noted like an app that did not answer, and not a failure of a model
  // The split (shared keys, and who an answer is billed to): what this member's keys paid for over a stretch of time, added
  // up by each user an answer says it is billed to (a workspace, a listing, an owner) and, where somebody else asked with
  // a key this member shares, by who asked. { billed: [{ handle, name, cover, answers, cost: { cost user's handle: sum } }], askers: [...] }
  async function split(me, range = {}) {
    const f = await fields(), all = await apps(), none = { billed: [], askers: [] };
    if (!me || !f.costs.length || !all.length) return none;
    const rows = await q(`WITH makers AS (SELECT lu.user_out AS id FROM mench.links lv JOIN mench.users x ON x.id = lv.user_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
          JOIN mench.links lu ON lu.user_in = x.id AND lu.type = $4 AND lu.post_in IS NULL AND lu.post_out IS NULL
          WHERE lv.user_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.post_in IS NULL AND lv.post_out IS NULL UNION SELECT unnest($5::bigint[])),
        mine AS (SELECT DISTINCT a.id FROM mench.links k JOIN mench.posts a ON a.id = k.post_in JOIN mench.chains c ON c.id = a.id
          WHERE k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM makers)
            AND ($6::timestamptz IS NULL OR c.time >= $6) AND ($7::timestamptz IS NULL OR c.time < $7))
      SELECT t.value AS kind, t.user_in AS who, n.user_in AS cost, count(DISTINCT m.id)::int AS answers, coalesce(sum(CASE WHEN n.value ~ '^[0-9]+([.][0-9]+)?$' THEN n.value::numeric ELSE 0 END), 0)::float8 AS total
      FROM mine m JOIN mench.links t ON t.post_in = m.id AND t.user_out IS NULL AND t.post_out IS NULL AND t.value = ANY($8) AND t.user_in <> $1
        LEFT JOIN mench.links n ON n.post_in = m.id AND n.user_in = ANY($3::bigint[]) AND n.user_out IS NULL AND n.post_out IS NULL
      GROUP BY 1, 2, 3`, [me.id, PAYS, f.costs.map(c => c.id), INCLUDE, all.map(a => a.id), range.from || null, range.to || null, [BILLED, ASKED_SHARED]]);
    if (!rows.length) return none;
    const users = await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set(rows.map(r => N(r.who)))]]);
    const by = { [BILLED]: new Map(), [ASKED_SHARED]: new Map() };
    for (const r of rows) { const u = users.find(x => N(x.id) === N(r.who)); if (!u) continue;
      const row = by[r.kind].get(N(r.who)) || { handle: u.handle, name: u.name || u.handle, cover: u.cover, answers: 0, cost: {} }; by[r.kind].set(N(r.who), row);
      row.answers = Math.max(row.answers, r.answers);
      const c = f.costs.find(x => x.id === N(r.cost)); if (c) row.cost[c.handle] = Math.round(((row.cost[c.handle] || 0) + N(r.total)) * 1e6) / 1e6; }
    const sorted = m => [...m.values()].sort((a, b) => Object.values(b.cost).reduce((t, x) => t + x, 0) - Object.values(a.cost).reduce((t, x) => t + x, 0) || b.answers - a.answers).slice(0, 60);
    return { billed: sorted(by[BILLED]), askers: sorted(by[ASKED_SHARED]) };
  }
  // How each model did for a member over a stretch of time: how often its answer was picked as the best, and how often it
  // was asked and did not answer. { picked: Map(version user → times), failed: Map(app id:model → times) }
  async function standing(me, range = {}) {
    const B = harness.BORN, T = await idsOf(q, [B.failed, B.bestAnswer]), picked = new Map(), failed = new Map();
    if (T[B.bestAnswer]) for (const r of await q(`SELECT a.creator AS version, count(*)::int AS n FROM mench.links b JOIN mench.posts a ON a.id = b.post_out JOIN mench.chains c ON c.id = a.id
      WHERE b.type = $1 AND b.user_in = $2 AND b.post_in IS NULL AND b.user_out IS NULL AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4) GROUP BY 1`, [T[B.bestAnswer], me.id, range.from || null, range.to || null])) picked.set(N(r.version), r.n);
    if (T[B.failed]) for (const r of await q(`SELECT l.num AS app, split_part(l.value, ' ', 1) AS model, count(*)::int AS n FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.user_in = $2 AND l.post_in IS NULL AND l.user_out IS NULL AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4)
        AND NOT (split_part(l.value, ' ', 2) = ANY($5)) GROUP BY 1, 2`, [T[B.failed], me.id, range.from || null, range.to || null, RULE_STOPS])) failed.set(N(r.app) + ':' + r.model, r.n);
    // by the handles a page knows them by: a version's user, or (for a model that never answered) its app and its own name
    const all = await apps(), users = picked.size ? await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[...picked.keys()]]) : [], out = { picked: [], failed: [] };
    for (const [id, n] of picked) { const u = users.find(x => N(x.id) === id); if (u) out.picked.push({ version: u.handle, n }); }
    const lists = new Map();
    for (const [k, n] of failed) { const i = k.indexOf(':'), app = all.find(a => a.id === N(k.slice(0, i))), model = k.slice(i + 1);
      if (app && !lists.has(app.id)) lists.set(app.id, await versions(app));
      const v = app ? lists.get(app.id).find(x => x.model === model) : null;
      out.failed.push({ app: app ? app.handle : '', appName: app ? app.name : '', model, version: v ? v.handle : '', name: v ? v.name : model, n }); }
    return out;
  }
  // Every member's picks, by the version that wrote the answer: for the index of every model (apps/3895802.js). Read at most once a minute.
  let pickedAll = { at: 0, by: new Map() };
  async function picksAll() {
    if (Date.now() - pickedAll.at < 60000) return pickedAll.by;
    const type = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer], by = new Map();
    if (type) for (const r of await q(`SELECT a.creator AS version, count(*)::int AS n FROM mench.links b JOIN mench.posts a ON a.id = b.post_out
      WHERE b.type = $1 AND b.post_in IS NULL AND b.user_out IS NULL AND b.user_in IS NOT NULL GROUP BY 1`, [type])) by.set(N(r.version), r.n);
    pickedAll = { at: Date.now(), by };
    return by;
  }
  // The answer its asker picks as the best of those their post was given (@BestAnswer): a link from the member at the
  // answer. One for each question: picking another moves it, and picking the same again takes it back.
  async function pickBest(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const type = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer];
    if (!type) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    if (!picking(me.id, 240)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    // an answer: a post by a version of an AI app, that says it was written for this member (the line that names who asked)
    const [a] = await q(`SELECT a.id, a.hashtag FROM mench.posts a WHERE lower(a.hashtag) = lower($1)
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = a.id AND k.user_in = $2 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($3))
      AND EXISTS (SELECT 1 FROM mench.links lu JOIN mench.users v ON v.id = lu.user_in AND ${BORN('v')} LIKE '%versions'
          JOIN mench.links lv ON lv.user_out = v.id AND lv.user_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.post_in IS NULL AND lv.post_out IS NULL
        WHERE lu.user_out = a.creator AND lu.type = $4 AND lu.post_in IS NULL AND lu.post_out IS NULL)`, [String(body.post || '').replace(/^#/, '').slice(0, 80), me.id, ASKS, INCLUDE, (await apps()).map(x => x.id)]);
    if (!a) throw new Say(Sx('SayOnlyTheMemberAnAnswerWasWrittenForPicksItAsT8x20', "Only the member an answer was written for picks it as the best"));
    return write(async run => {
      const has = await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = $3 AND post_in IS NULL AND user_out IS NULL`, [type, me.id, a.id]);
      pickedAll.at = 0;
      if (has.length) { for (const l of has) await add(run, site, me.id, VOID, { voids: N(l.id) }); return { ok: true, post: a.hashtag, on: false }; }
      // the other answers to the same question that this member picked before: let go, so each question has one
      const others = await run(`SELECT b.id FROM mench.links b JOIN mench.links r1 ON r1.post_in = b.post_out AND r1.type = $4 AND r1.user_in IS NULL AND r1.user_out IS NULL
          JOIN mench.links r0 ON r0.post_in = $3 AND r0.type = $4 AND r0.post_out = r1.post_out AND r0.user_in IS NULL AND r0.user_out IS NULL
        WHERE b.type = $1 AND b.user_in = $2 AND b.post_in IS NULL AND b.user_out IS NULL AND b.post_out <> $3`, [type, me.id, a.id, REPLY]);
      for (const l of others) await add(run, site, me.id, VOID, { voids: N(l.id) });
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5)`, [site.id, me.id, type, me.id, a.id]);
      return { ok: true, post: a.hashtag, on: true, moved: others.length };
    });
  }

  /* ---------- the harness (harness.js, apps/5705432.js) ----------
     Which model answers, what answers may cost, and who answers when an app cannot: each a choice its member makes under
     @AIHarness, read here from the links that place them under its options and fields, and each thing decided for them
     said on the answer it was decided for. Nothing below asks an AI anything. */
  // What a member chose: { policy: balanced | lowest | best, fallback, day, month (US dollars, or null), over: stop | cheapest }
  // `note`: the note, or notes, being answered (an id, a list of them, or { rows } for a draft): what it says of a setting holds over the member's own (harness.js, settings)
  async function harnessOf(me, note) {
    const B = harness.BORN, at = await idsOf(q, [...harness.CHOSEN, ...Object.keys(harness.TWINS), B.lead]), ids = Object.values(at).filter(id => id !== at[B.lead]);
    // the AI app chosen to go first in a ranking (@AIOrchestrator): this user is placed under one of the field's choices (the
    // newest, should there be two), and that choice is placed under its AI app (server.js, leadChoices)
    const [lead] = at[B.lead] ? await q(`SELECT a.user_in AS app FROM mench.links l JOIN mench.links o ON o.user_in = $2 AND o.user_out = l.user_in AND o.type = ANY($3) AND o.post_in IS NULL AND o.post_out IS NULL
        JOIN mench.links a ON a.user_out = l.user_in AND a.user_in = ANY($4::bigint[]) AND a.type = ANY($3) AND a.post_in IS NULL AND a.post_out IS NULL
      WHERE l.user_out = $1 AND l.type = ANY($3) AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id + 0 DESC LIMIT 1`, [me.id, at[B.lead], PLACED, (await apps()).filter(x => x.service).map(x => x.id)]) : [];
    const rows = ids.length ? await q(`SELECT l.user_in, l.value FROM mench.links l WHERE l.user_out = $1 AND l.user_in = ANY($2::bigint[]) AND l.type = ANY($3) AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id`, [me.id, ids, PLACED]) : [];
    return harness.settings(at, rows, note && ids.length ? await refsIn(note, ids) : [], { lead: lead ? N(lead.app) : null, byKey: !!me.viaKey });
  }
  // the references of a note, or of several, that name one of these, in the order they are written: [{ user_in, value }]
  const refsIn = async (note, ids) => { if (note && note.rows) return note.rows.filter(r => ids.includes(N(r.user_in)));
    const posts = [...new Set((Array.isArray(note) ? note : [note]).map(N).filter(Boolean))]; if (!posts.length) return [];
    return q(`SELECT l.user_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.user_in = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY array_position($1::bigint[], l.post_in), ${ledgerOrder.LEADS('l')}`, [posts, ids]); };
  // What a member paid for and got nothing: a service that had begun and gave no answer, a new model tried, a reading for an AI
  // feature that came back empty (@FailedAnswer, failedAt). It counts toward their budgets as an answer does
  async function nothingBy(me, { from = null, to = null } = {}) {
    const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!type) return [];
    return (await q(`SELECT l.num AS app, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.value ~ ' [0-9]+ [0-9]+ [0-9.-]+$'
      AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4)`, [me.id, type, from, to])).map(r => ({ app: N(r.app), at: +new Date(r.time), ...harness.stopRead(r.value) })).filter(x => x.took);
  }
  // What a member's answers cost in the last 24 hours and the last 30 days, in US dollars: the @AICostUSD values on the
  // posts an AI's own users wrote (a version, a picture or video model, an app) that name the member as the one who
  // asked. A post anyone else wrote does not count, whatever it says. Kept twenty seconds; an answer written clears it.
  const paid = new Map(), flying = new Map();                // flying: what the answers being written right now are taken to cost, for each member
  // `kinds`: the lines that count a post to this user: PAYS for a member (they asked with their own key, or their shared key paid), BILLED for a workspace
  async function paidBy(me, f, kinds = PAYS) {
    const pk = kinds === PAYS ? me.id : me.id + ':' + kinds.join('|');
    const had = paid.get(pk); if (had && Date.now() - had.at < 20000) return had.v;
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, all = await apps();
    let v = { day: 0, week: 0, month: 0 };
    if (usd && all.length) {
      const [r] = await q(`WITH makers AS (SELECT lu.user_out AS id FROM mench.links lv JOIN mench.users x ON x.id = lv.user_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
            JOIN mench.links lu ON lu.user_in = x.id AND lu.type = $4 AND lu.post_in IS NULL AND lu.post_out IS NULL
            WHERE lv.user_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.post_in IS NULL AND lv.post_out IS NULL UNION SELECT unnest($5::bigint[]))
        SELECT coalesce(sum(CASE WHEN c.time >= now() - interval '24 hours' THEN n.v ELSE 0 END), 0)::float8 AS day, coalesce(sum(CASE WHEN c.time >= now() - interval '7 days' THEN n.v ELSE 0 END), 0)::float8 AS week, coalesce(sum(n.v), 0)::float8 AS month
        FROM mench.links k JOIN mench.posts a ON a.id = k.post_in JOIN mench.chains c ON c.id = a.id
          JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.links l WHERE l.post_in = a.id AND l.user_in = $3 AND l.user_out IS NULL AND l.post_out IS NULL) n ON true
        WHERE k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($2) AND c.time >= now() - interval '30 days' AND a.creator IN (SELECT id FROM makers)`, [me.id, kinds, usd.id, INCLUDE, all.map(a => a.id)]);
      v = { day: N(r.day), week: N(r.week), month: N(r.month) };
      if (kinds === PAYS) for (const x of await nothingBy(me, { from: new Date(Date.now() - 30 * 86400000) })) { const c = x.took.cost || 0, ago = Date.now() - x.at; v.month += c; if (ago < 7 * 86400000) v.week += c; if (ago < 86400000) v.day += c; }
    }
    if (paid.size > 5000) paid.clear();
    paid.set(pk, { at: Date.now(), v });
    return v;
  }
  // What the ledger calls users of the harness at this moment, by the handles they were born with: every name the harness
  // says is the ledger's, so a renamed option is called what it is called now.
  async function titles(borns) {
    const at = await idsOf(q, borns), rows = Object.keys(at).length ? await q(`SELECT id, handle, name FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(at)]) : [], out = {};
    for (const b of borns) { const r = rows.find(x => N(x.id) === at[b]); out[b] = r ? (r.name || r.handle) : ''; }
    return out;
  }
  const POLICY = { balanced: harness.BORN.balanced, lowest: harness.BORN.lowest, best: harness.BORN.best, picks: harness.BORN.picks };
  const spentSays = async b => harness.spentSays(b, (await titles(['aiusage'])).aiusage);      // the budget is raised on AI Settings, by the name the ledger gives it
  // Where a member's budgets stand: { caps, spent, which, share, state }. state: none (no budget set), ok, near (four
  // fifths of one spent) or spent; `which` is the budget nearest its end, day or month.
  async function budgetOf(me, f, set, always = false, kinds = PAYS) {
    const caps = { day: set.day, week: set.week || null, month: set.month };      // the week (@AIBudgetWeekly)
    if (!caps.day && !caps.week && !caps.month && !always) return { caps, spent: { day: 0, week: 0, month: 0 }, which: '', share: 0, state: 'none' };      // with no budget set, an answer does not wait for the sum
    const had = await paidBy(me, f, kinds), air = flying.get(me.id) || 0, spent = { day: had.day + air, week: (had.week || 0) + air, month: had.month + air };
    if (!caps.day && !caps.week && !caps.month) return { caps, spent, which: '', share: 0, state: 'none' };
    const [which, share] = ['day', 'week', 'month'].filter(k => caps[k]).map(k => [k, spent[k] / caps[k]]).sort((a, b) => b[1] - a[1])[0];
    return { caps, spent, which, share, state: share >= 1 ? 'spent' : share >= 0.8 ? 'near' : 'ok' };
  }
  /* ---------- the limits on one AI app and on one model (AI Settings) ----------
     A member's limit on an app or a model is a link of the type @AIAppBudget or @AIModelBudget from them to it, the most
     its answers may cost in any 30 days its value, in US dollars (harness.js LIMITS). The newest stands. What each app and
     each model cost is read back from the answers in US dollars, as paidBy reads the whole: by the version or model that
     wrote each answer, and the app that lists it. Kept twenty seconds, and cleared when an answer is written. */
  const eachPaid = new Map();
  async function limitsOf(me) {
    const B = harness.BORN, t = await idsOf(q, [B.appBudget, B.modelBudget]), out = { apps: new Map(), models: new Map(), types: t };
    const types = [t[B.appBudget], t[B.modelBudget]].filter(Boolean);
    if (!me || !types.length) return out;
    const rows = await q(`SELECT type, user_out, value FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [me.id, types]);
    for (const r of rows) { const v = Number(String(r.value || '').replace(/[$,\s]/g, '')); const to = N(r.type) === t[B.appBudget] ? out.apps : out.models;
      if (Number.isFinite(v) && v > 0) to.set(N(r.user_out), v); else to.delete(N(r.user_out)); }
    return out;
  }
  async function paidEach(me, f) {
    const had = eachPaid.get(me.id); if (had && Date.now() - had.at < 20000) return had.v;
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, all = await apps(), v = { apps: new Map(), models: new Map() };
    if (usd && all.length) {
      const rows = await q(`WITH makers AS (SELECT lu.user_out AS id, lv.user_in AS app FROM mench.links lv JOIN mench.users x ON x.id = lv.user_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
            JOIN mench.links lu ON lu.user_in = x.id AND lu.type = $4 AND lu.post_in IS NULL AND lu.post_out IS NULL
            WHERE lv.user_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.post_in IS NULL AND lv.post_out IS NULL UNION SELECT a, a FROM unnest($5::bigint[]) a)
        SELECT a.creator AS model, (SELECT m.app FROM makers m WHERE m.id = a.creator ORDER BY m.app LIMIT 1) AS app, coalesce(sum(n.v), 0)::float8 AS v
        FROM mench.links k JOIN mench.posts a ON a.id = k.post_in JOIN mench.chains c ON c.id = a.id
          JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.links l WHERE l.post_in = a.id AND l.user_in = $3 AND l.user_out IS NULL AND l.post_out IS NULL) n ON true
        WHERE k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($2) AND c.time >= now() - interval '30 days' AND a.creator IN (SELECT id FROM makers)
        GROUP BY a.creator`, [me.id, PAYS, usd.id, INCLUDE, all.map(a => a.id)]);
      for (const r of rows) { const x = N(r.v) || 0; v.models.set(N(r.model), (v.models.get(N(r.model)) || 0) + x); if (r.app) v.apps.set(N(r.app), (v.apps.get(N(r.app)) || 0) + x); }
      for (const x of await nothingBy(me, { from: new Date(Date.now() - 30 * 86400000) })) if (x.took.cost) { const app = all.find(a => a.id === x.app), of = app && (await versions(app)).find(u => u.model.replace(/\s+/g, '') === x.model);
        if (app) v.apps.set(app.id, (v.apps.get(app.id) || 0) + x.took.cost); if (of) v.models.set(N(of.id), (v.models.get(N(of.id)) || 0) + x.took.cost); }
    }
    if (eachPaid.size > 5000) eachPaid.clear();
    eachPaid.set(me.id, { at: Date.now(), v });
    return v;
  }
  // What the answers written as an agent cost in the last 30 days, whoever asked and whoever paid, in US dollars, with what is in the air
  async function paidAs(agentId) {
    const f = await fields(), field = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, usd = field ? N(field.id) : 0; if (!usd) return 0;
    const [r] = await q(`SELECT coalesce(sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END), 0)::float8 AS v FROM mench.links g JOIN mench.chains c ON c.id = g.post_in JOIN mench.links l ON l.post_in = g.post_in AND l.user_in = $2 AND l.user_out IS NULL AND l.post_out IS NULL
      WHERE g.user_in = $1 AND g.post_in IS NOT NULL AND g.user_out IS NULL AND g.post_out IS NULL AND c.time >= now() - interval '30 days'
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = g.post_in AND k.user_in IS NOT NULL AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($3))`, [N(agentId), usd, PAYS]);
    return (r ? N(r.v) || 0 : 0) + (flying.get(N(agentId)) || 0);
  }
  // what is said where an agent's limit is reached, or ''
  async function agentPast(agent) { const past = await agents.over(agent); if (!past) return ''; const born = agentRules.BORN.limit; return harness.limitSays(agent.name, past.spent, past.cap, (await titles([born]))[born] || ''); }
  // whether a limit the member set stops this app or this model: { kind: 'app' | 'model', id, spent, cap }, or null
  async function overLimit(me, f, appId, versionId, lim = null) {
    lim = lim || await limitsOf(me);
    const cap = lim.apps.get(N(appId)) || null, mcap = versionId ? lim.models.get(N(versionId)) || null : null;
    if (!cap && !mcap) return null;
    const each = await paidEach(me, f), a = each.apps.get(N(appId)) || 0, m = versionId ? each.models.get(N(versionId)) || 0 : 0;
    if (cap && a >= cap) return { kind: 'app', id: N(appId), spent: a, cap };
    if (mcap && m >= mcap) return { kind: 'model', id: N(versionId), spent: m, cap: mcap };
    return null;
  }
  // Set, change or take off the member's limit on one app or one model, from AI Settings: { to: the app's or the model's
  // handle, value: US dollars, empty to take it off }. Written as the member; the limit before is voided.
  async function setLimit(site, me, body) {
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const B = harness.BORN, t = await idsOf(q, [B.appBudget, B.modelBudget]);
    const [u] = await q(`SELECT id, handle, name FROM mench.users WHERE lower(handle) = lower($1)`, [String(body && body.to || '').replace(/^@/, '').slice(0, 60)]);
    if (!u) throw new Say(Sx('SayNoSuchSource', "No such source"));
    const all = await apps(), app = all.find(a => a.id === N(u.id));
    let type = app ? t[B.appBudget] : 0;
    if (!app) { const [v] = await q(`SELECT 1 FROM mench.links lv JOIN mench.users x ON x.id = lv.user_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
        JOIN mench.links lu ON lu.user_in = x.id AND lu.user_out = $2 AND lu.type = $3 AND lu.post_in IS NULL AND lu.post_out IS NULL
      WHERE lv.user_in = ANY($1::bigint[]) AND lv.type = $3 AND lv.post_in IS NULL AND lv.post_out IS NULL LIMIT 1`, [all.map(a => a.id), u.id, INCLUDE]);
      if (v) type = t[B.modelBudget]; }
    if (!type) throw new Say(Sx('SayALimitIsSetOnAnAIModelOrOneOfItsVersions3okz', "A limit is set on an AI model or one of its versions"));
    const typed = String(body.value ?? '').replace(/[$,\s]/g, ''), value = typed === '' ? null : Number(typed);
    if (value !== null && !(Number.isFinite(value) && value > 0 && value < 1e7)) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
    const kept = value === null ? null : String(Math.round(value * 100) / 100);
    return write(async run => {
      const had = await run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [me.id, u.id, type]);
      if (kept === null ? !had.length : had.length === 1 && String(had[0].value) === kept) return { ok: true, chains: 0, to: u.handle, value: kept };
      for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) });
      if (kept !== null) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, type, me.id, u.id, kept]);
      return { ok: true, chains: had.length + (kept === null ? 0 : 1), to: u.handle, value: kept };
    });
  }
  // what a member is shown of their budgets and choices (AI Usage): never a key
  async function budget(me) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const set = await harnessOf(me), f = await fields(), b = await budgetOf(me, f, set, true), at = await idsOf(q, [harness.BORN.profile, harness.BORN.auto, harness.BORN.guard]);
    const named = async id => id ? (await q(`SELECT handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [id]))[0] || null : null;
    // the member's guardrails (guard.js), as AI Usage says them: which masks are on by the names the ledger gives them, and how many words each list holds (never the words)
    const gs = await guard.of(me).catch(() => null), gu = gs ? gs.users : {};
    const rules = !gs ? null : { profile: await named(at[harness.BORN.guard]), masks: guardRules.KINDS.filter(k => gs.kinds.has(k) && gu[k]).map(k => ({ handle: gu[k].handle, name: gu[k].name })),
      lists: [['words', gs.words], ['never', gs.never], ['neverAnswer', gs.neverAnswer]].filter(([k]) => gu[k]).map(([k, list]) => ({ handle: gu[k].handle, name: gu[k].name, count: list.length })), mask: gu.mask ? { handle: gu.mask.handle, name: gu.mask.name } : null };
    // the limits on one app or one model, with what each cost in the last 30 days, by the names the ledger gives them (AI Settings)
    // every app the member connected and every model that answered them in the last 30 days, with any they set a limit on
    const lim = await limitsOf(me), each = await paidEach(me, f), all = await apps(), mine = new Set((await connections(q, me).catch(() => [])).map(c => N(c.app)));
    const appIds = [...new Set([...mine, ...lim.apps.keys(), ...[...each.apps.keys()].filter(id => each.apps.get(id) > 0)])].filter(id => all.some(a => a.id === id));
    const modelIds = [...new Set([...lim.models.keys(), ...[...each.models.keys()].filter(id => each.models.get(id) > 0 && !all.some(a => a.id === id))])];
    const ids = [...appIds, ...modelIds], who = ids.length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [ids]) : [];
    const said = (list, caps, spentOf) => list.map(id => { const u = who.find(x => N(x.id) === id); return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover, cap: caps.get(id) || null, spent: Math.round((spentOf.get(id) || 0) * 1e6) / 1e6 } : null; })
      .filter(Boolean).sort((x, y) => (y.cap ? 1 : 0) - (x.cap ? 1 : 0) || y.spent - x.spent || String(x.name).localeCompare(String(y.name)));
    const T = lim.types, type = async id => id ? (await q(`SELECT handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about FROM mench.users WHERE id = $1`, [id]))[0] || null : null;
    return { ok: true, policy: set.policy, fallback: set.fallback, over: set.over, caps: b.caps, spent: { day: Math.round(b.spent.day * 1e6) / 1e6, week: Math.round((b.spent.week || 0) * 1e6) / 1e6, month: Math.round(b.spent.month * 1e6) / 1e6 }, state: b.state, which: b.which,
      limits: { apps: said(appIds, lim.apps, each.apps), models: said(modelIds, lim.models, each.models), app: await type(T[harness.BORN.appBudget]), model: await type(T[harness.BORN.modelBudget]) },
      alerts: set.alerts,
      profile: await named(at[harness.BORN.profile]), auto: await named(at[harness.BORN.auto]),
      fields: { day: f.dayCap ? { handle: f.dayCap.handle } : null, week: f.weekCap ? { handle: f.weekCap.handle } : null, month: f.monthCap ? { handle: f.monthCap.handle } : null },
      answer: set.answer, loopEvery: set.loopEvery, rules,
      features: await features.shown(me).catch(e => { log('[ai] the AI features of member ' + me.id + ' could not be read: ' + String(e && e.message || e).slice(0, 160)); return null; }),      // AI Features (apps/3895805.js)
      told: await brief.counts(me).catch(() => []) };      // what their AIs are told beyond a post: how many posts of each kind they wrote (brief.js)
  }
  // each version's score, as All Models adds it up (apps/3895802.js): asked for at most every ten minutes
  let rated = { at: 0, by: new Map() };
  async function ratings() {
    if (!scores || Date.now() - rated.at < 600000) return rated.by;
    try { rated = { at: Date.now(), by: await scores() }; } catch (e) { rated = { at: Date.now() - 540000, by: rated.by }; log('[ai] the scores of the models could not be read: ' + String(e && e.message).slice(0, 160)); }
    return rated.by;
  }
  // A model reached through another service ("anthropic/claude-opus-5.5" at @OpenRouter) is the same model as the one
  // its maker lists ("claude-opus-5-5" under @Claude), so it is taken to score the same: matched by its id without the
  // maker's name in front, dots and dashes read alike. Kept ten minutes.
  let twins = { at: 0, by: new Map() };
  async function sameModel(all, by, model) {
    if (Date.now() - twins.at > 600000) {
      const m = new Map();
      for (const a of all.filter(x => x.service && !x.service.open)) for (const v of await versions(a)) if (v.handle && by.has(v.handle.toLowerCase())) m.set(plainId(v.model), by.get(v.handle.toLowerCase()));
      twins = { at: Date.now(), by: m };
    }
    const hit = twins.by.get(plainId(model));
    return hit === undefined ? null : hit;
  }
  // The answers a member picked as best in the last 180 days (@BestAnswer), counted for each model as @Auto names its
  // candidates (app id:model id): { by: Map, kind }. For posts of one kind (the first word of the question's hashtag)
  // where the member has picks of that kind, else over all their picks, with kind ''.
  async function picksOf(me, kind) {
    const type = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer], none = { by: new Map(), kind: '' };
    if (!type) return none;
    const rows = await q(`SELECT a.creator AS version, qp.hashtag FROM mench.links b JOIN mench.posts a ON a.id = b.post_out JOIN mench.chains c ON c.id = b.id
        LEFT JOIN mench.links r ON r.post_in = a.id AND r.type = $3 AND r.user_in IS NULL AND r.user_out IS NULL LEFT JOIN mench.posts qp ON qp.id = r.post_out
      WHERE b.type = $1 AND b.user_in = $2 AND b.post_in IS NULL AND b.user_out IS NULL AND c.time >= now() - interval '180 days'`, [type, me.id, REPLY]);
    if (!rows.length) return none;
    const idOf = new Map();                                  // a version's user → the candidate it is
    for (const a of (await apps()).filter(x => x.service)) for (const v of await versions(a)) idOf.set(v.id, a.id + ':' + v.model);
    const count = list => { const by = new Map(); for (const r of list) { const id = idOf.get(N(r.version)); if (id) by.set(id, (by.get(id) || 0) + 1); } return by; };
    const same = kind ? rows.filter(r => route.kindOf(r.hashtag) === kind) : [], ofKind = count(same);
    return ofKind.size ? { by: ofKind, kind } : { by: count(rows), kind: '' };
  }
  // how many characters a model counts as one token, as the ledger says for it or, where it says nothing, for its maker's models; null: four, as anywhere
  async function perToken(f, id) {
    if (!f.perToken || !id) return null;
    const [r] = await q(`SELECT l.value FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND (l.user_out = $3 OR l.user_out IN (SELECT a.user_in FROM mench.links v JOIN mench.links a ON a.user_out = v.user_in AND a.type = $2 AND a.post_in IS NULL AND a.post_out IS NULL
      WHERE v.user_out = $3 AND v.type = $2 AND v.post_in IS NULL AND v.post_out IS NULL)) ORDER BY (l.user_out = $3) DESC, l.id DESC LIMIT 1`, [N(f.perToken.id), INCLUDE, N(id)]), v = Number(r && r.value);
    return v >= 1 && v <= 8 ? v : null;
  }
  // a version's list price as the rules read it: looked up at most every five minutes (an answer is costed at the price of that moment, priceOf)
  const listed = new Map();
  async function listPrice(f, id) {
    const had = listed.get(id); if (had && Date.now() - had.at < 300000) return had.p;
    const p = await priceOf(f, id), usd = f.usd ? N(f.usd.id) : 0, out = p && p.input !== undefined && p.output !== undefined && p.currency === usd ? { input: p.input, output: p.output, per: await perToken(f, id) } : null;
    if (listed.size > 2000) listed.clear();
    listed.set(id, { at: Date.now(), p: out });
    return out;
  }
  // Every model a member's keys can answer with: for each AI app they connected, the versions the ledger lists that the
  // key can use, each with its price and score. An app that refused a moment ago (its credit, its key) is left out
  // until that clears; `skip`: apps left out besides.
  // `shared`: the connections shared with a workspace the post names (sharedFor): each stands in place of the member's own for its app
  async function candidates(me, f, skip = new Set(), shared = null, ask = true) {
    const all = await apps(), by = await ratings(), out = [], boxed = await sandboxOf();
    const conns = shared && shared.size ? [...shared.values(), ...(await connections(q, me)).filter(c => !shared.has(c.app))] : await connections(q, me);
    // the limits the member set on one app or one model (AI Settings): one past its limit is not among those chosen from. A key shared with them answers under its workspace's budgets
    const lim = await limitsOf(me), each = lim.apps.size || lim.models.size ? await paidEach(me, f) : null, past = (map, spent, id) => !!(each && id && map.get(id) && (spent.get(id) || 0) >= map.get(id));
    if (ask) await Promise.all(conns.map(c => { const app = all.find(a => a.id === c.app); return app && app.service && !skip.has(app.id) ? offered(me, app, c.key) : null; }));      // every maker at once: one after the other, a first question waited for the sum of them
    for (const c of conns) {
      const app = all.find(a => a.id === c.app);
      if (!app || !app.service || skip.has(app.id)) continue;
      if (!c.shared && past(lim.apps, each ? each.apps : null, app.id)) continue;
      const l = last.get(me.id + ':' + app.id);
      if (l && !l.ok && l.trouble && Date.now() - l.at < 600000) continue;
      const can = await offered(me, app, c.key, ask), vs = (await versions(app)).filter(v => !can || has(can, v.model));
      // a key whose models the ledger does not list answers with the one its member chose; a service the ledger does not mirror offers that one beside the versions that have answered
      if (c.model && !vs.some(v => v.model === c.model) && (!vs.length || app.service.open)) vs.push({ id: 0, handle: '', name: c.model, model: c.model });
      for (const v of vs) if (c.shared || !past(lim.models, each ? each.models : null, N(v.id)))
        out.push({ id: app.id + ':' + v.model, app: app.id, the: app, h: { key: c.key, model: v.model, conn: c.id, ...(c.shared ? { shared: c.shared } : {}) }, name: v.name || v.model, price: v.id ? await listPrice(f, v.id) : null,
          score: v.handle && by.has(v.handle.toLowerCase()) ? by.get(v.handle.toLowerCase()) : app.service.open ? await sameModel(all, by, v.model) : null, video: !!app.service.video, draws: !!app.service.draws, films: !!app.service.films, web: !!app.service.web, code: !!app.service.code && boxed.has(app.id) });
    }
    return out;
  }
  // What the rules are told of a post: its words as they read, what it and its tree show, the tree it starts, the thread
  // it answers, and whether it acts through a connection. { w: { weight, why }, need, est, tree }
  // `extra`: the characters of what the post is told beyond itself (brief.js). They are part of what is sent, so they count
  // toward what the answer is taken to cost; how heavy the post is, is the post's own.
  // `asks`: what the post asks of the model that answers it, said by the AI commands it references (askedBy). No word of
  // the post is read for it.
  function shapeOf(me, text, { tree = null, files = [], thread = 0, through = false, extra = 0, asks = {} }) {
    const videos = files.filter(x => x.kind === 'video').length, chars = String(text).length + (tree ? tree.text.length : 0);
    const w = route.weigh({ text, chars, files: files.length, videos, tree: tree ? tree.posts : 0, thread, acts: through, deep: !!asks.deep, quick: !!asks.quick });
    if ((w.why === 'deep' || w.why === 'quick') && asks.names && asks.names[w.why]) w.by = asks.names[w.why];      // the command, by the name the ledger gives it today
    return { w, need: route.needs(asks, { videos, admin: !!me.admin }), est: route.estimate(w.weight, chars + (N(extra) || 0), files.length), tree: tree ? tree.posts : 0 };
  }
  // What a post that references @AIReview or @AIConsensus is told before its own words (apps/7694832.js): '' where it asks for
  // neither, or where there is nothing to review or to weigh (it is then answered as any post is). A review is of the
  // answer the post replies to; a consensus is of the answers given to the post it replies to, or to the post that one answered.
  // Only answers written for this member are read, each as they may read it. A reply to one idea of an answer is about that answer.
  async function arenaTold(me, p, them, told = []) {
    const asks = await askedBy(p.id); if (!asks.review && !asks.consensus) return '';
    const forMe = `EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = b.id AND k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($2))`;
    const over = await talk.up(p.id, 4), at = over[1] && over[1].how === 'holds' ? 1 : 0, ids = [over[at], over[at + 1]].filter(Boolean).map(r => r.id);
    const near = ids.length ? await q(`SELECT b.id, b.hashtag, u.handle, ${forMe} AS answer FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = ANY($3::bigint[])`, [me.id, ASKS, ids]) : [], up = near.find(r => N(r.id) === ids[0]);
    if (!up) return '';
    if (asks.consensus) {
      const asked = (up.answer && near.find(r => N(r.id) === ids[1])) || up;
      const rows = await q(`SELECT b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.links r JOIN mench.posts b ON b.id = r.post_in JOIN mench.users u ON u.id = b.creator
        WHERE r.post_out = $3 AND r.type = $4 AND r.user_in IS NULL AND r.user_out IS NULL AND ${forMe} AND b.id <> $5 ORDER BY b.id LIMIT $6`, [me.id, ASKS, asked.id, REPLY, p.id, arenaRules.MOST.answers]), may = await readers.tells(them, rows.map(r => r.id)), list = []; told.push(...may);
      for (const r of rows) if (may.has(N(r.id))) { const words = await readAs(r, me); if (words !== null) list.push({ hashtag: r.hashtag, by: r.handle, text: arenaRules.wordsOf(words) }); }
      if (list.length >= 2) return arenaRules.consensusText(asked.hashtag, list);
    }
    return asks.review && up.answer ? arenaRules.reviewText({ hashtag: up.hashtag, by: up.handle }) : '';
  }
  // What these posts ask of the model that answers them: the AI commands they reference (harness.js ASKS), each by what
  // apps/5705432.js is told of it. { deep, quick, web, draws, films, names: { deep: 'Deep Thinking', ... } }. A part of a team
  // and a step of a workflow are asked what their own post references and what the post above them does.
  async function askedBy(...posts) {
    const ids = [...new Set(posts.map(x => N(x)).filter(Boolean))], cmds = ids.length ? (await apps()).filter(a => a.command) : [];
    return commands.read(cmds, cmds.length ? await refsIn(ids, cmds.map(a => a.id)) : []);
  }
  // What the model that answers is told because of the commands a note references: each says what the skill that references
  // it says (skills.js, about), with the value the note gives it. A command with no such skill is told nothing. `app`: the
  // app that answers, since what it can do decides part of what it is told
  const askedSays = (asked, app, me, { web = false } = {}) => (asked.all || []).map(c => ({ id: c.id, handle: c.handle, name: c.name, says: skill.about(c.id, { value: c.born === 'videolength' ? asked.seconds || '' : c.value, member: me.handle,
    pictures: app.service && app.service.draws ? 1 : '', videos: app.service && app.service.films ? 1 : '', web: web ? 1 : '' }) })).filter(x => x.says);
  const askedRule = (list, me) => (list.length ? skill('AnswerTheWayANoteAsks', { member: me.handle, asks: list.map(x => ({ name: x.name, says: x.says })) }) : '');
  // the answers whose ideas these notes reply to: an agent, say, is named on the answer and not on each of its ideas
  const wholesOf = async (notes, from = false) => { const out = []; for (const id of notes) { const over = await talk.up(id, 2).catch(() => []), r = over[from ? 0 : 1]; if (r && r.how === 'holds') out.push(r.id); } return out; };
  // Whether a note is itself what an AI is told: a skill, an instruction, a memory, a document, a pack. A command it
  // references is what it is about, so it asks nobody by it
  async function contextKinds() { const K = await brief.kinds().catch(() => ({})), pack = await brief.packUser().catch(() => null), at = await idsOf(q, ['skill']);
    return [...new Set([...Object.values(K).map(k => N(k.id)), pack ? N(pack.id) : 0, N(at.skill) || 0].filter(Boolean))]; }
  const tellsAI = async refs => { const kinds = await contextKinds(); return (refs || []).some(id => kinds.includes(N(id))); };
  // Off the Record (@OffTheRecord; harness.js): which of these posts reference the command. A post that asks this way
  // does, and so does each answer to it (it says so on itself), so both are found by the one link.
  async function offRecordAmong(ids) {
    const list = [...new Set((ids || []).map(N).filter(Boolean))], cmd = list.length ? (await apps()).find(a => a.asks === 'offrecord') : null;
    return new Set(cmd ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = $2 AND user_out IS NULL AND post_out IS NULL`, [list, cmd.id])).map(r => N(r.post_in)) : []);
  }
  // What a post is told beyond itself, read once for the choosing and the answering of one post (brief.js): kept twenty seconds.
  // A guardrail's words never sent (guard.js) leave out what holds one.
  const toldMemo = new Map();
  async function toldFor(site, me, p, text, g, agent = null, also = [], pays = me.id) {      // agent: the custom agent that answers (its own context is told, and no other agent's); also: the other posts the answer is told; pays: whose key pays, who reads it too
    const k = [me.id, p.id, agent ? agent.id : 0, pays].join(':'), had = toldMemo.get(k);
    if (had && Date.now() - had.at < 20000) return had.told;
    const never = g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null;
    const bare = !!(await askedBy(p.id).catch(() => ({}))).offrecord;      // asked off the record: nothing that is the member's own is told
    const told = await brief.gather({ site, me, p, text, skip: never, agent, bare, also, pays }).catch(e => { log('[ai] what #' + p.hashtag + ' is told beyond itself could not be read: ' + String(e && e.message).slice(0, 160)); return { text: '', ids: [], used: {}, chars: 0 }; });
    if (toldMemo.size > 500) toldMemo.clear();
    toldMemo.set(k, { at: Date.now(), told });
    return told;
  }

  // The protocol, as the AI is told it: live from the ledger's own names for each kind of link.
  function rules(app, model, me, m, seconds = 0) {            // seconds: how long the note asks a video to be (@VideoLength)
    const kind = id => { const x = m.of(id); return x ? x.name + (x.about ? ': ' + x.about : '') : ''; };
    const link = id => m.mark(id) + 'name   ' + kind(id);
    return skill('AnswerANoteInIdeas', { ai: app.name, model, member: me.handle, 'most ideas': MOST_IDEAS, 'most references': MOST_REFS, mention: link(AI_LINKS[0]), reply: link(REPLY), opposing: link(AI_LINKS[3]), next: link(NEXT),
      pictures: app.service.draws ? MOST_PICTURES : '', videos: app.service.films ? MOST_VIDEOS : '', 'least seconds': seconds || SECONDS.least, 'most seconds': seconds || SECONDS.most, 'usual seconds': seconds || SECONDS.usual });
  }

  // An agent's notebook, where everybody who reads the answer may read each closed note something in it came from. Otherwise it is neither told nor written
  const notebookFor = async (p, me, agent, pays) => { const n = await agents.notebookOf(me, agent).catch(() => null); return n && await allMay(p, { beside: n.from, pays }) ? n : null; };
  // The whole tree a post starts. An AI that is asked is shown not the post alone but every post it leads on to, and
  // every post those lead on to, however deep: a tree of posts is a decision tree, and what its writer means is in the
  // whole of it. The tree is read level by level, each post once; a post met again on another branch is named there and
  // shown where it first stands. Each post comes with its words as written (its references to users and posts in them,
  // with their marks) and with the photos and videos it shows. What the AI is shown, its answer may tell: so a post that not
  // everybody who reads the answer may read (`them`: readers.js) is named by its hashtag alone. The words are trimmed only
  // where a tree is larger than an AI can be sent.
  const TREE_MOST = 600, TREE_CHARS = 120000, TREE_EACH = 4000, TREE_FILES = 18;
  async function treeOf(me, p, them) {
    const kids = new Map(), rows = new Map(), may = new Set(), seen = new Set([N(p.id)]);
    let level = [N(p.id)], levels = 0, cut = false, first = Array.isArray(p.leads);      // p.leads: a draft has no links yet, so the posts its words lead to are handed in, in the order it names them (Send Preview)
    while (level.length) {
      const got = first ? await q(`SELECT $2::bigint AS up, b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = ANY($1::bigint[]) ORDER BY array_position($1::bigint[], b.id)`, [p.leads.map(N).filter(Boolean), N(p.id)])
      : await q(`SELECT l.post_in AS up, b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.links l JOIN mench.posts b ON b.id = l.post_out JOIN mench.users u ON u.id = b.creator
        WHERE l.post_in = ANY($1::bigint[]) AND l.type = ${NEXT} AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [level]);
      first = false;
      const next = [], had = rows.size;
      for (const id of await readers.tells(them, got.map(r => r.id))) may.add(id);
      for (const r of got) {
        const up = N(r.up), id = N(r.id);
        if (!seen.has(id)) { if (seen.size > TREE_MOST) { cut = true; continue; } seen.add(id); rows.set(id, r); if (may.has(id)) next.push(id); }      // (what a note leads to is part of what it says: one that may not be told is named, and nothing under it)
        if (!(kids.get(up) || []).includes(id)) kids.set(up, [...(kids.get(up) || []), id]);
      }
      if (rows.size > had) levels++;
      level = next;
    }
    if (!rows.size) return { text: '', files: [], ids: [], posts: 0, levels: 0 };
    // the words of every post that may be shown, read as each reader may read it, with the names put back
    const bodies = new Map();
    for (const [id, r] of rows) if (may.has(id)) { const b = await openBody({ id: r.id, body: r.body, creator: r.creator }, me); if (b !== null && b !== undefined) bodies.set(id, String(b)); }
    const names = await pub.lookup(q, [...bodies.values()], []);
    const lines = [], files = [], ids = [], placed = new Map();
    let left = TREE_CHARS, short = 0;
    const walk = async (id, place, depth) => {
      const r = rows.get(id), pad = '  '.repeat(depth);
      if (placed.has(id)) { lines.push(pad + place + ' #' + r.hashtag + ': ' + skill.line('SayWhatAnAICannotSee', 'note met again', { place: placed.get(id) })); return; }
      placed.set(id, place);
      if (!bodies.has(id)) { lines.push(pad + place + ' #' + r.hashtag + ' by @' + r.handle + ': ' + skill.line('SayWhatAnAICannotSee', 'note limited')); }
      else {
        ids.push(id);
        const words = pub.named(bodies.get(id), names).trim(), take = left > 0 ? words.slice(0, Math.min(TREE_EACH, left)) : words.split('\n')[0].slice(0, 160);
        if (take.length < words.length) short++;
        left -= take.length;
        const shows = files.length < TREE_FILES ? await filesOf(id) : [];
        for (const f of shows) if (files.length < TREE_FILES) files.push(f);
        lines.push(pad + place + ' #' + r.hashtag + ' by @' + r.handle + ':', ...take.split('\n').map(l => pad + '  ' + l), ...(shows.length ? [pad + '  ' + skill.line('SayWhatAnAICannotSee', 'note shows', { files: shows.map(f => '@' + f.handle).join(', ') })] : []));
      }
      const under = kids.get(id) || [];
      for (let i = 0; i < under.length; i++) await walk(under[i], place + '.' + (i + 1), depth + 1);
    };
    const top = kids.get(N(p.id)) || [];
    for (let i = 0; i < top.length; i++) await walk(top[i], String(i + 1), 0);
    const text = skill('ReadATreeAsDecisions', { count: rows.size, levels, short, cut, most: TREE_MOST, tree: lines.join('\n') });
    return { text, files, ids, posts: rows.size, levels };
  }

  // One answer. `tree`: the tree the post starts, where it was read already. `via`: what the harness decided for this
  // answer (@Auto's reason, a budget that is spent) and may still decide (whether another app answers when this one cannot).
  // What an answer is taken to cost counts against its member's budgets while it is being written.
  // What on Mench bears on a post (`context`: the users and posts it names, and those a search on its words finds) is the
  // same for every model that answers it for its member, so it is read once and kept two minutes. A post asked of every
  // version of every app would be searched once for each of them, six searches a time, all at once, and half of the answers
  // failed. Each answer is handed lists of its own, since it takes out of them what its member's rules bar.
  const aroundMemo = new Map();                              // site:member:post:what it says → { at, read }
  const nearOf = around => ({ sources: around.users.map(u => '@' + u.handle + ' (' + u.name + ')' + (u.about ? ': ' + u.about : '')).join('\n'), notes: around.posts.map(x => '#' + x.hashtag + ': ' + x.title).join('\n') });      // as an AI is shown them
  const aroundOf = (site, me, text, postId) => {
    const key = site.id + ':' + me.id + ':' + N(postId) + ':' + require('crypto').createHash('sha1').update(String(text)).digest('hex'), now = Date.now();
    const mine = read => read.then(r => ({ ...r, users: (r.users || []).map(u => ({ ...u })), posts: (r.posts || []).map(x => ({ ...x })) }));
    for (const [k, v] of aroundMemo) if (now - v.at >= 120000) aroundMemo.delete(k);
    const held = aroundMemo.get(key);
    if (held) return mine(held.read);
    const read = Promise.resolve().then(() => context(site, me, text, postId));
    aroundMemo.set(key, { at: now, read });
    read.catch(() => { if ((aroundMemo.get(key) || {}).read === read) aroundMemo.delete(key); });      // a reading that failed is not kept: the next answer reads again
    return mine(read);
  };
  // The answers under way: each from the moment it is asked for until it is written or given up. A deploy stops the old
  // server while some may still be with their makers: the server waits for them (server.js, SIGTERM), and one that is
  // still not back when it must go is noted at its post (cutShort), so its writer sees which of those asked is missing.
  const underWay = new Set();
  // Answers take turns (harness.turns). A post asked of every version has some forty answers at once. Six of them at a time
  // read what they are told (the post's tree, their member's context, the files), and the posts they write are written two at
  // a time, through connections kept for that (server.js), so the pages keep theirs. Nothing is held while a model answers:
  // the turn to read is given back before it is asked. An answer in line is under way like any other, so a server asked to
  // stop waits for it or notes it (cutShort).
  // (what a restart leaves at the post of an answer it cut off, and which answer gets what: CUT and cutKind, above the module)
  const READ_AT_ONCE = 6, WRITE_AT_ONCE = 2;
  const reading = harness.turns(READ_AT_ONCE), writing = harness.turns(WRITE_AT_ONCE);
  const wpool = writePool || pool, wq = writePool && writePool !== pool ? async (sql, args) => (await writePool.query(sql, args)).rows : q;
  const turnsNow = () => ({ reading: { busy: reading.busy(), waiting: reading.waiting(), longest: reading.longest() }, writing: { busy: writing.busy(), waiting: writing.waiting(), longest: writing.longest() } });
  // Nothing is both written and noted: an answer noted here is asked again, so one that came back while its note was being
  // written would be answered twice. From the moment a server begins to note, no answer writes a post (writeOne); a post
  // being written at that moment is let through first, a second and a half at the most; and an answer whose own post is on
  // the ledger (air.written) stands, whatever of its bookkeeping the stop cuts.
  const halt = { at: 0, writing: 0 };
  const cutShort = async ({ loops = [] } = {}) => {      // loops: the posts of the loops whose run this stop cut off (server.js)
    halt.at = Date.now();
    for (let i = 0; i < 30 && halt.writing > 0; i++) await new Promise(r => setTimeout(r, 50));
    const seen = new Set(), left = [...underWay].filter(a => { if (a.air && a.air.written) return false; const k = a.post.id + ':' + a.app.id + ':' + a.model; if (seen.has(k)) return false; seen.add(k); return true; });
    const rerun = new Set(loops.map(N));
    await Promise.all(left.map(a => failedAt(a.site, a.me, a.post.id, a.app.id, a.model, cutKind(a, rerun))));
    return left.length;
  };
  async function answer(site, me, p, app, h, opts) {
    const via = (opts && opts.via) || {};
    const air = { cost: 0, ids: [me.id] }, mine = { site, me, post: p, app, model: h.model, air, at: Date.now(), once: !!via.again, fell: !!via.fell, plain: !(via.rank || via.flow || via.team || via.teamSaid || via.batch || via.got || via.fell || via.tried || me.viaKey) };      // (a post written through a key is its program's to send again)
    underWay.add(mine);
    // the member's own wait between a post and its answer (@AIResponseDelay): 5, 10 or 30 seconds, or none. Once for a
    // post: an app that stands in for one that could not answer, the further parts of a team or a workflow, and an answer
    // asked again after a restart do not wait again
    if (!via.fell && !via.tried && !via.flow && !via.team && !via.teamSaid && !via.again) { const set = await harnessOf(me, p.id).catch(() => null); if (set && set.delay > 0) await new Promise(r => setTimeout(r, Math.min(30, set.delay) * 1000)); }
    air.read = await reading.take();      // its turn to read what it is told: given back in answerNow before its model is asked, or here where it ends sooner
    try { return await answerNow(site, me, p, app, h, opts, air); }
    // an answer that could not be prepared or written (the ledger was busy, say) is noted at its post as one its maker
    // did not give is, so its writer sees which of those asked is missing; what the member is told otherwise is its own note
    catch (e) { if (!(e instanceof Say)) await failedAt(site, me, p.id, app.id, h.model, 'error'); throw e; }
    finally { air.read(); underWay.delete(mine); for (const id of air.ids) { if (air.cost) { const left = (flying.get(id) || 0) - air.cost; if (left > 1e-9) flying.set(id, left); else flying.delete(id); } for (const k of [...paid.keys()]) if (k === id || String(k).startsWith(id + ':')) paid.delete(k); } }
  }
  /* Asked again after a restart. A deploy stops the old server; an answer still with its maker after the
     22 seconds it waits is noted at its post (cutShort). Until now that note was all: the answer was never asked again, and
     main is pushed to dozens of times a day. Now a note that ends in `again` is taken up by the server that follows, within the
     minute (server.js, the background job @JobAnswersAgain): the note is taken back and the answer is asked once more, with its
     member's own key, as the post asks it today. Asked once: cut off a second time, it is noted as `restart` and left. An
     answer a loop asked for is asked again too, where the loop's run had ended: `againloop` (a run that was itself cut off is
     made again whole by the loop clock, and asks its answers then). No email is sent a second time. */
  // the answers to ask again, one run for a member and a post: { member, site, post, hashtag, loop, asks: [{ link, app, model, late }] }
  // (loop: a loop's run asked for them. A loop's post published by hand is answered as any post is, so one post can have a run of each)
  async function cutRuns() {
    const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!type) return [];
    const rows = await q(`SELECT l.id, l.user_in AS member, l.post_out AS post, l.num AS app, l.value, c.domain, c.time, p.hashtag FROM mench.links l JOIN mench.chains c ON c.id = l.id JOIN mench.posts p ON p.id = l.post_out
      WHERE l.type = $1 AND (l.value LIKE $2 OR l.value LIKE $3) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY l.id LIMIT 400`, [type, '% ' + CUT.again, '% ' + CUT.loop]);
    return cutGroups(rows);
  }
  // One run of them. Each note is taken back first, so nothing is asked twice whatever happens next. Then what was cut off
  // is asked once more (wakeApps, `again`). One that came too late, or that the post no longer asks (its app is no longer
  // connected, its key no longer has the model, a budget is spent meanwhile), is noted as a restart left it: `restart`.
  // A loop's answers are asked as its run asked them: `me` is the loop's writer as that run made it (server.js, answersDue).
  // leave: nothing of this run is asked (its loop is paused or is no longer a loop): each is noted as a restart left it.
  async function askAgain(site, me, run, { leave = '' } = {}) {
    for (const link of [...run.asks.map(a => a.link), ...(run.twice || [])]) await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, link]);
    const now = leave ? [] : run.asks.filter(a => !a.late);
    let taken = new Set(), went = 0;
    if (now.length) try { const out = await wakeApps(site, me, { id: run.post, hashtag: run.hashtag }, { again: now.map(a => ({ app: a.app, model: a.model })) }); taken = new Set(out.again || []); went = out.went || 0; }
      catch (e) { log('[ai] the answers to #' + run.hashtag + ' that a restart cut off were not asked again: ' + String(e && e.message || e).slice(0, 160)); }
    const left = run.asks.filter(a => !taken.has(a.app + ':' + cutModel(a.model))), not = run.asks.length - went;
    for (const a of left) await failedAt(site, me, run.post, a.app, a.model, CUT.over);
    log('[ai] #' + run.hashtag + ', cut off by a restart: ' + (went ? went + (went === 1 ? ' answer is' : ' answers are') + ' asked again' : 'nothing is asked again')
      + (not ? '; ' + not + (not === 1 ? ' is' : ' are') + ' left as not answered' + (leave ? ' (' + leave + ')' : now.length < run.asks.length ? ' (noted more than half an hour ago)' : '') : '') + ', for member ' + me.id);
    return { asked: went, left: not };
  }
  /* What stands at a note for whoever wrote it, said under it on its page:
       coming   the answers on their way: { handle, name, cover, model, since, fell: does it answer in the place of one that could not }
       lost     the AIs asked in the last week that did not answer, and why: a kind of trouble, or the rule of their member's
                own that stopped it, as failedAt notes it. Not said any more once that app has answered, or another in its place.
                `again`: can it be asked again by hand? One a restart cut off is asked again by itself (askAgain), and not while
                another answers in its place */
  const LOST_FOR = 7 * 86400000;
  async function standingAt(me, id) {
    if (!me || !me.id || me.viaKey) return undefined;
    const all = await apps(), face = async (appId, model) => { const a = all.find(x => x.id === N(appId)); return a ? { app: a.id, handle: a.handle, name: a.service && model && model !== '-' ? await titleOf(a, model).catch(() => a.name) : a.name, cover: a.cover || '', model } : null; };
    const asked = []; for (const a of underWay) if (a.me.id === me.id && N(a.post.id) === N(id) && !(a.air && a.air.written)) { const f = await face(a.app.id, a.model); if (f) asked.push({ ...f, since: a.at, fell: !!a.fell }); }
    const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed], rows = type ? await q(`SELECT l.id, l.num AS app, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = $1 AND l.user_in = $2 AND l.post_out = $3 AND l.post_in IS NULL AND l.user_out IS NULL AND c.time > $4 ORDER BY l.id DESC LIMIT 60`, [type, me.id, N(id), new Date(Date.now() - LOST_FOR)]) : [], lost = [], coming = stillComing(asked, rows);
    if (rows.length) {
      const f = await fields(), after = await q(`SELECT a.id, a.creator, EXISTS (SELECT 1 FROM mench.links s WHERE s.post_in = a.id AND s.user_in = $5 AND s.user_out IS NULL AND s.post_out IS NULL) AS stands FROM mench.links r JOIN mench.posts a ON a.id = r.post_in
        WHERE r.post_out = $1 AND r.type = $2 AND r.user_in IS NULL AND r.user_out IS NULL AND a.id > $6 AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = a.id AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($4))`, [N(id), REPLY, me.id, ASKS, f.fell ? N(f.fell.id) : 0, N(rows[rows.length - 1].id)]);
      const by = new Map((await writersOf([...new Set(after.map(a => N(a.creator)))], all)).map(w => [w.id, w])), kindOf = async (appId, model) => { const a = all.find(x => x.id === N(appId)); if (a && model && model !== '-') for (const kind of ['image', 'video']) if ((await mediaOf(a, kind)).some(v => cutModel(v.model) === model)) return kind; return 'chat'; };
      const came = (a, appId, kind) => a.stands || (by.has(N(a.creator)) ? by.get(N(a.creator)).app === appId && by.get(N(a.creator)).kind === kind : N(a.creator) === appId);
      for (const r of rows) { const { model, why } = harness.stopRead(r.value);
        const kind = await kindOf(r.app, model);
        if (lost.some(x => x.app === N(r.app) && x.model === model) || coming.some(x => x.app === N(r.app)) || after.some(a => N(a.id) > N(r.id) && came(a, N(r.app), kind))) continue;
        const a = await face(r.app, model); if (a) lost.push({ ...a, why, at: r.time, again: why !== CUT.again && why !== CUT.loop && !coming.some(x => x.fell) }); }
    }
    return coming.length || lost.length ? { coming, lost } : undefined;
  }
  // Those that did not answer, asked once more by whoever wrote the note: one question of theirs, as the note asks it today
  async function askOnceMore(site, me, tag) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const [p] = await q(`SELECT id, hashtag, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(tag || '').replace(/^#/, '')]);
    if (!p || N(p.creator) !== me.id) throw new Say(Sx('SayOnlyWhoWroteANoteAsksItsAIsAgain6h2k', "Only who wrote a note asks its AIs again"));
    const lost = ((await standingAt(me, p.id)) || { lost: [] }).lost.filter(x => x.again); if (!lost.length) return { ok: true, asks: [] };
    const out = await wakeApps(site, me, { id: N(p.id), hashtag: p.hashtag }, { again: lost.map(x => ({ app: x.app, model: x.model })), hand: true });
    return { ok: true, asks: [...out], held: out.held || [], stopped: out.stopped || undefined };
  }
  /* Thread Memory (threadmemory.js): what a member keeps of one conversation, told to the answers their AI writes in it.
     Theirs to turn on in AI Settings (an AI feature, apps/3895805.js): it spends their tokens. */
  const threadsKept = often();
  /* The conversation a note is a reply in (conversation.js): what every answer is told of it, whoever answers.
       talkOver   the notes above a note, as its writer may read them, kept twenty seconds: the choosing and each of the answers of one note ask for the same
       talkTold   what of it this app is told: { whole (is all of it told as it was written), chars, text (its words, for a guardrail to read), notes, left, say(files) } */
  const quietOfAnswers = () => made('what an answer says of itself', async () => { const f = await fields(), at = await idsOf(q, [threads.BORN.feature, harness.BORN.line, ...Object.values(guardRules.BORN)]);
    return new Set([...await settings(), ...measured(f), ...Object.values(at), ...Object.values(await brief.kinds().catch(() => ({}))).map(k => k.id), ...(await apps()).filter(a => a.command).map(a => a.id)].map(N)); });
  const talk = talks({ q, pub, openBody, readers, filesOf, quiet: quietOfAnswers, says: new Set([...ASKS, PAID, BILLED]) }), talkMemo = new Map();
  async function talkOver(me, p, them) {
    const k = me.id + ':' + p.id, had = talkMemo.get(k); if (had && Date.now() - had.at < 20000) return had.got;
    const got = talk.read(me, p.id, { them }); if (talkMemo.size > 500) talkMemo.clear();
    talkMemo.set(k, { at: Date.now(), got }); got.catch(() => talkMemo.delete(k));
    return got;
  }
  async function talkTold(app, t) {
    const own = app ? new Set([app.id, ...(await versions(app).catch(() => [])).map(v => v.id)]) : new Set(), f = talks.fit(t.notes);
    const notes = f.notes.map(n => ({ note: n.hashtag, by: n.by, answers: n.answers, you: own.has(n.creator), short: n.short, gap: (n.gap || 0) + (n === f.notes[1] ? t.passed : 0), hidden: n.hidden, words: n.words, parts: n.ideas.length, about: n.idea, ideas: n.ideas.map(x => ({ idea: x.hashtag, says: x.words })) }));
    return { ...f, left: f.left + t.passed, whole: f.whole && !t.passed, text: f.notes.map(n => [n.hashtag, n.words, ...n.ideas.map(x => x.words)].join('\n')).join('\n'), say: files => (notes.length ? skill('ShowAConversationFromItsFirstNote', { notes, files: (files || []).map(x => '- ' + x).join('\n') }) : '') };
  }
  // of these pictures and videos, the ones an AI made: their source was written by a version of an AI app, or by the app itself. Only those are changed or gone on from: a photo a member took is not
  async function madeIn(files) {
    if (!files.length) return [];
    const by = new Map((await q(`SELECT lower(handle) AS h, creator FROM mench.users WHERE lower(handle) = ANY($1)`, [files.map(f => f.handle.toLowerCase())])).map(r => [r.h, N(r.creator)])), all = await apps(), wrote = new Set((await writersOf([...new Set(by.values())], all)).map(w => w.id).concat(all.filter(a => a.service).map(a => a.id)));
    return files.filter(f => wrote.has(by.get(f.handle.toLowerCase())));
  }
  // the conversation a note is in, by the links alone: the ids from the note up to its first note (the last of them)
  const chainUp = async postId => [N(postId), ...(await talk.up(postId, threads.MOST.up)).map(r => r.id)];
  // a kept post's own words: what stands between its title and the first line that only references (what it is, who asked, its limits, what it took)
  const wordsKept = text => { const lines = String(text || '').replace(/\r/g, '').split('\n').slice(1), end = lines.findIndex(l => /^[;:,.]?[@#][A-Za-z0-9]+$/.test(l.trim())); return (end < 0 ? lines : lines.slice(0, end)).join('\n').trim(); };
  const readAs = async (row, me) => { const body = row ? await openBody({ id: row.id, body: row.body, creator: row.creator }, me) : null; return body === null || body === undefined ? null : pub.named(String(body), await pub.lookup(q, [body], [])).trim(); };
  // A note an AI wrote of others for its member alone (the summary of a conversation, an agent's notebook) leads to each closed note it holds
  // something of: it is told where every one of them may be, whoever may read the note itself
  const madeFrom = async id => (await q(`SELECT DISTINCT post_out FROM mench.links WHERE post_in = $1 AND type = ${NEXT} AND post_out IS NOT NULL AND user_in IS NULL AND user_out IS NULL`, [id])).map(r => N(r.post_out));
  const fromLines = ids => [...new Set(ids.map(N))].slice(-40).map(id => '#' + id);
  // what a member keeps of the conversation a post is in: { root, chain (ids, the post first), memory: { id, hashtag, text, mine, link, from } | null, pins: [{ id, hashtag, by, text, link }] }
  async function threadOf(me, postId) {
    const at = await idsOf(q, Object.values(threads.BORN)); if (!me || !at[threads.BORN.of]) return null;
    const chain = await chainUp(postId), root = chain[chain.length - 1];
    const [l] = await q(`SELECT id, num FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = $3 AND user_out IS NULL AND post_in IS NULL ORDER BY id + 0 DESC LIMIT 1`, [at[threads.BORN.of], me.id, root]);
    let memory = null;
    if (l && N(l.num)) { const [row] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = $1`, [N(l.num)]), text = await readAs(row, me);
      if (text !== null) memory = { id: N(row.id), hashtag: row.hashtag, text: wordsKept(text), mine: N(row.creator) === me.id, link: N(l.id), from: await madeFrom(row.id) }; }
    const pins = [];
    if (at[threads.BORN.pin]) for (const r of await q(`SELECT l.id AS link, b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.links l JOIN mench.posts b ON b.id = l.post_out JOIN mench.users u ON u.id = b.creator
        WHERE l.type = $1 AND l.user_in = $2 AND l.num = $3 AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY l.id LIMIT $4`, [at[threads.BORN.pin], me.id, root, threads.MOST.pins])) {
      const text = await readAs(r, me); if (text !== null) pins.push({ id: N(r.id), hashtag: r.hashtag, by: r.handle, text, link: N(r.link) }); }
    return { root, chain, memory, pins, at };
  }
  // After an answer: the summary is written again where it is due (threadmemory.js, due), by the model the member chose for the
  // feature, with their key, kept as a post only they read. Never waited for by the answer, and an answer stands without it.
  // next: the characters the reply after this answer would be told of the conversation, were it told whole
  async function threadKeep(site, me, done, t, d, next) {
    const since = t.memory ? t.memory.id : 0, fresh = [N(done.id), ...t.chain].filter(id => id > since);
    if (!threads.due({ next, most: talks.MOST.all, fresh: fresh.length })) return null;
    const alone = await forAlone(me), [fu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [t.at[threads.BORN.feature] || 0]);
    if (!alone || !fu) return null;
    const all = await talk.read(me, done.id, { from: true, them: { who: [me.id] } }), newer = all.notes.filter(n => n.id > since && !n.hidden), quiet = await offRecordAmong(newer.map(n => n.id)).catch(() => new Set()), notes = newer.filter(n => !quiet.has(n.id));      // a note asked off the record, and each answer to it, is left out of the summary
    const posts = notes.map(n => ({ by: n.by, text: [n.words, ...n.ideas.map(x => x.words)].join('\n\n') }));
    if (!posts.length) return null;
    const [first] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = $1`, [t.root]), top = await readAs(first, me), name = (top || (first ? first.hashtag : '')).split('\n')[0].replace(/[@#]/g, '').trim().slice(0, 80);
    const shut = [...await readers.limitsOf(notes.flatMap(n => [n.id, ...n.ideas.map(x => x.id)]))].filter(([, l]) => l).map(([id]) => id);
    const made = await aside(site, me, { app: d.app.handle, model: d.h.model, may: () => threadsKept(me.id, 40), ...threads.ask({ before: t.memory ? t.memory.text : '', posts, skipped: since ? 0 : all.passed }), words: true,
      refs: [fu.handle], limits: [alone], more: fromLines([...(t.memory ? t.memory.from : []), ...shut]), reshape: threads.clean,
      title: Sx('SayThreadMemoryOf9t5h', "Thread memory of: {}", name) });
    await threadSet(site, me, t.root, made.id, t.at);
    log('[ai] the thread memory of a conversation of member ' + me.id + ' was written again as #' + made.hashtag + ', from ' + posts.length + ' posts');
    return made;
  }
  // the memory a member keeps of a conversation is this post from now on (0: none): the link before is voided
  async function threadSet(site, me, root, postId, at) {
    return write(async run => {
      const had = await run(`SELECT id, num FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = $3 AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [at[threads.BORN.of], me.id, root]);
      if (postId ? had.length === 1 && N(had[0].num) === N(postId) : !had.length) return 0;
      for (const l of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]);
      if (postId) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6)`, [site.id, me.id, at[threads.BORN.of], me.id, root, N(postId)]);
      return had.length + (postId ? 1 : 0);
    });
  }
  // What Context Hub shows of a member's thread memories (apps/7694814.js): each conversation they keep a memory of or pinned posts to
  async function threadList(me) {
    const at = await idsOf(q, Object.values(threads.BORN)); if (!me || !at[threads.BORN.of]) return [];
    const rows = await q(`SELECT DISTINCT ON (root) root, link, memory FROM (
        SELECT l.post_out AS root, l.id AS link, l.num AS memory FROM mench.links l WHERE l.type = $1 AND l.user_in = $3 AND l.post_out IS NOT NULL AND l.user_out IS NULL AND l.post_in IS NULL
        UNION ALL SELECT l.num AS root, 0 AS link, 0 AS memory FROM mench.links l WHERE l.type = $2 AND l.user_in = $3 AND l.post_out IS NOT NULL AND l.num IS NOT NULL AND l.user_out IS NULL AND l.post_in IS NULL) x ORDER BY root, link DESC`, [at[threads.BORN.of], at[threads.BORN.pin] || 0, me.id]);
    const out = [];
    for (const r of rows.slice(-60).reverse()) { const one = await threadShown(me, N(r.root)).catch(() => null); if (one) out.push(one); }
    return out;
  }
  async function threadShown(me, postId) {
    const t = await threadOf(me, postId); if (!t) return null;
    const [first] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = $1`, [t.root]), top = await readAs(first, me); if (top === null) return null;
    let by = null, when = null;
    if (t.memory) { const [w] = await q(`SELECT u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, (SELECT time FROM mench.chains WHERE id = $1) AS time FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = $1`, [t.memory.id]); if (w) { by = { handle: w.handle, name: w.name }; when = w.time; } }
    // how long the conversation is: every post that replies to its first post, or to one that does (counted to 400)
    const [size] = await q(`WITH RECURSIVE down(id) AS (SELECT $1::bigint UNION SELECT l.post_in FROM mench.links l JOIN down ON l.post_out = down.id WHERE l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL)
      SELECT count(*)::int AS n FROM (SELECT id FROM down LIMIT $3) x`, [t.root, REPLY, threads.MOST.up]);
    return { root: first.hashtag, title: top.split('\n')[0].replace(/[@#]/g, '').trim().slice(0, 120) || first.hashtag, posts: size ? size.n : t.chain.length,
      memory: t.memory ? { id: t.memory.id, post: t.memory.hashtag, text: t.memory.text, chars: t.memory.text.length, mine: t.memory.mine, by, at: when } : null, pins: t.pins.map(x => ({ post: x.hashtag, by: x.by, title: x.text.split('\n')[0].replace(/[@#]/g, '').trim().slice(0, 80) })) };
  }
  // A member writes the memory of a conversation themselves, or pins posts to it: { post: the hashtag of any post in it, text, pins }.
  // `text` given: their own words become the memory (a post of theirs, limited to them), or none where it is empty. `pins` given: the posts pinned are these.
  async function threadSave(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const tag = String(body && body.post || '').replace(/^#/, '').slice(0, 80), [row] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tag]);
    if (!row || await readAs(row, me) === null) throw new Say(Sx('SayThatNoteIsNotOneYouCanOpen', "That note is not one you can open"));
    const t = await threadOf(me, N(row.id)); if (!t) throw new Say(Sx('SayThreadMemoryIsNotReadyOnThisLedgerYet', "Thread memory is not ready on this ledger yet"));
    let chains = 0;
    if (body.text !== undefined) {
      const words = String(body.text || '').replace(/\r/g, '').trim().slice(0, threads.MOST.summary + 600);
      if (!words) chains += await threadSet(site, me, t.root, 0, t.at);
      else if (!t.memory || words !== t.memory.text) {
        const alone = await forAlone(me), [fu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [t.at[threads.BORN.feature] || 0]);
        if (!alone || !fu) throw new Say(Sx('SayThreadMemoryIsNotReadyOnThisLedgerYet', "Thread memory is not ready on this ledger yet"));
        const [first] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = $1`, [t.root]), top = await readAs(first, me) || first.hashtag;
        // their own words, as they typed them: a post of theirs that only they read. A line of theirs that begins as a reference would end the memory's words, so it is set in from the edge
        const done = await pub.publish(pool, q, { site, me, text: [Sx('SayThreadMemoryOf9t5h', "Thread memory of: {}", top.split('\n')[0].replace(/[@#]/g, '').trim().slice(0, 80)), words.split('\n').map(l => (/^[;:,.=]?[@#]/.test(l.trim()) ? '· ' + l.trim() : l)).join('\n'), '@' + fu.handle, alone, ...(t.memory ? fromLines(t.memory.from) : [])].join('\n') });
        chains += 1 + await threadSet(site, me, t.root, N(done.id), t.at);
      }
    }
    if (body.pins !== undefined && t.at[threads.BORN.pin]) {
      const want = [];
      for (const h of threads.pinsFrom(Array.isArray(body.pins) ? body.pins.join(' ') : body.pins)) { const [b] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [h]);
        if (!b || await readAs(b, me) === null) throw new Say(Sx('SayIsNotANoteYouCanOpenSoItCannotBePinned0ucc', "#{} is not a note you can open, so it cannot be pinned", h)); want.push(N(b.id)); }
      chains += await write(async run => { let n = 0;
        const had = await run(`SELECT id, post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND num = $3 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [t.at[threads.BORN.pin], me.id, t.root]);
        for (const l of had) if (!want.includes(N(l.post_out))) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]); n++; }
        for (const id of want) if (!had.some(l => N(l.post_out) === id)) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6)`, [site.id, me.id, t.at[threads.BORN.pin], me.id, id, t.root]); n++; }
        return n; });
    }
    return { ok: true, chains, thread: await threadShown(me, N(row.id)) };
  }
  async function answerNow(site, me, p, app, h, { m, keep, tree: read = null, via = {} }, air) {
    let limited = keep.length > 0; const them = await readers.everyone({ id: p.id });      // everybody who reads the answer: what it is told, each of them may read
    // whoever's key pays reads it as well: that counts for what is told beside the question. `spoken`: what of either kind was told, asked about once more as the answer is written (allMay)
    const payer = payerOf(me, h), besides = payer === me.id ? them : await readers.everyone({ id: p.id, also: [payer] }), spoken = { asked: [], beside: [], pays: payer };
    // the question: the post as its reader sees it, the posts it answers (oldest first), what it shows, and what on Mench bears on it
    const names = await pub.lookup(q, [p.body], []), say = body => pub.named(String(body || ''), names).trim();
    const talk = await talkOver(me, p, them), heard = await talkTold(app, talk), threadIds = new Set([N(p.id), ...talk.ids]);      // the conversation the note is a reply in, from its first note on (conversation.js)
    // Thread Memory (above): the notes its member pinned to this conversation are told, and where they turned it on its summary
    // too, once the conversation is longer than is told whole. A post written through a key or by a loop is told neither.
    // Off the Record: nothing the member keeps of the conversation is told, no agent's notebook is told or kept, and no
    // summary is written after this answer. The answer says so on itself (below), which is how it is found again.
    const offAsk = await askedBy(p.id).catch(() => ({})), offRecord = !!offAsk.offrecord;
    let tm = null, tmDoer = null, tmSaid = '', tmUsed = [];
    if (!me.viaKey && !me.viaLoop && !offRecord) try { tmDoer = await featureDoer(me, threads.BORN.feature); tm = await threadOf(me, p.id); } catch (e) { log('[ai] the thread memory of #' + p.hashtag + ' could not be read: ' + String(e && e.message).slice(0, 160)); tm = null; }
    if (tm) {
      const may = await readers.tells(besides, tm.pins.map(x => x.id)), pins = tm.pins.filter(x => !threadIds.has(x.id) && may.has(x.id));
      const memory = tmDoer && tm.memory && !heard.whole && await allMay(p, { asked: tm.memory.from }) ? tm.memory : null;      // (a summary is told where every closed note it holds something of may be)
      spoken.beside.push(...pins.map(x => x.id)); if (memory) spoken.asked.push(...memory.from);
      tmSaid = threads.toldText({ memory, pins, member: me.handle });
      if (memory) tmUsed.push({ id: memory.id, sent: Math.min(memory.text.length, threads.MOST.summary + 200) });
      for (const x of pins) { tmUsed.push({ id: x.id, sent: Math.min(x.text.length, threads.MOST.pin) }); threadIds.add(x.id); }
    }
    const tree = read || await treeOf(me, p, them);                                 // every post this one leads on to, to the end
    spoken.asked.push(...talk.ids, ...tree.ids);
    for (const id of tree.ids) threadIds.add(id);
    // Guardrails (guard.js): a post that holds a word its member never sends, or answers or leads to a post that does, is
    // sent to no AI. A batch that is coming back was sent before: its answer is written.
    const spaces = await spacesFor(me, p.id), g = await guardOf(me, spaces), never = t => (g.set.never.length ? guardRules.holds(t, g.set.never) : '');
    // who an answer is for (a workspace, a listing, an owner the post names), and whose key pays: the member's own, or one shared with a workspace
    const billed = await billedOf(p.id).catch(() => []);
    air.ids = [...new Set([payer, ...(h.shared ? [h.shared.workspace.id] : [])])];
    { const word = via.got ? '' : never(say(p.body) + '\n' + heard.text + '\n' + tmSaid + '\n' + (tree.text || '') + '\n' + (via.teamSaid || ''));
      if (word) {
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, g.born('never'));
        log('[ai] #' + p.hashtag + ' was not sent to @' + app.handle + ' for member ' + me.id + ': it holds a word they never send');
        return;
      } }
    // (the sum-up of a ranking is sent no photo or video: each model read what the post shows for its own order)
    const files = via.rank && via.rank.step === 'sum' ? [] : [...(await filesOf(p.id)).slice(0, 12), ...tree.files], before = talk.notes.flatMap(n => n.files).filter(f => !files.some(x => x.handle === f.handle));
    // what the conversation showed is shown again, before what the note itself shows: the photo a first question was about, and the picture or the video a reply is about
    const seenAgain = await seeable(app.service, h.key, before, talks.MOST.files), shown = await seeable(app.service, h.key, files, 12 + TREE_FILES, seenAgain.spent);
    let around = await aroundOf(site, me, say(p.body), p.id);
    { const said = new Set(talk.notes.flatMap(n => [n.hashtag, ...n.ideas.map(x => x.hashtag)]).map(h => h.toLowerCase())); around = { ...around, posts: around.posts.filter(x => !said.has(String(x.hashtag).toLowerCase())) }; }      // a note of the conversation is shown whole already
    // Off the Record: the posts Mench finds near a post by its words are anyone's open posts, and stay. A post of context
    // among them (one that names a kind, or is a pack) does not: found this way it would be told all the same.
    if (offRecord && around.posts.length) try {
      const K = await brief.kinds(), pack = await brief.packUser().catch(() => null), kindIds = [...Object.values(K).map(k => N(k.id)), ...(pack ? [N(pack.id)] : [])];
      const ctx = new Set((await q(`SELECT DISTINCT lower(b.hashtag) AS h FROM mench.posts b JOIN mench.links k ON k.post_in = b.id AND k.user_in = ANY($2::bigint[]) AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = ''
        WHERE lower(b.hashtag) = ANY($1)`, [around.posts.map(x => String(x.hashtag).toLowerCase()), kindIds])).map(r => r.h));
      around = { ...around, posts: around.posts.filter(x => !ctx.has(String(x.hashtag).toLowerCase())) };
    } catch (e) { around = { ...around, posts: [] }; log('[ai] the posts near #' + p.hashtag + ' could not be told apart from context, so none is told: ' + String(e && e.message).slice(0, 160)); }
    // What its member switched off in Context Hub, and what they left out of this one post in Send Preview, is not named among
    // the posts found near it either: an open memory would otherwise still reach the model, by its title
    if (around.posts.length) try {
      const gone = new Set([...await brief.offFor(me), ...await brief.leftOutFor(me, p.id)]);
      if (gone.size) { const tags = new Set((await q(`SELECT lower(hashtag) AS h FROM mench.posts WHERE id = ANY($1::bigint[])`, [[...gone]])).map(r => r.h)); around = { ...around, posts: around.posts.filter(x => !tags.has(String(x.hashtag).toLowerCase())) }; }
    } catch (e) { log('[ai] what member ' + me.id + ' switched off could not be taken out of the posts near #' + p.hashtag + ': ' + String(e && e.message).slice(0, 160)); }
    if (g.set.never.length) { around.users = around.users.filter(u => !never(u.handle + ' ' + u.name + ' ' + (u.about || ''))); around.posts = around.posts.filter(x => !never(x.hashtag + ' ' + x.title)); }      // nor is anything around it that holds one
    // the harness's context (brief.js): the instructions, skills, memory and knowledge of its member that apply to this post, found by fixed rules
    // answered as a custom agent (apps/7694826.js): what it is for and its notebook go before the post, and the context that names it is told
    const agent = via.agent || null, notebook = agent && !offRecord ? await notebookFor(p, me, agent, payer) : null, role = agent ? agentRules.roleText(agent, notebook) : '';
    // Model Arena (apps/7694832.js): a post that references @AIReview or @AIConsensus is told what that asks, and for a consensus the answers to weigh
    const arenaSaid = await arenaTold(me, p, them, spoken.asked).catch(e => { log('[ai] what a review or a consensus is told could not be read: ' + String(e && e.message).slice(0, 160)); return ''; });
    if (arenaSaid && !via.got) { const word = never(arenaSaid); if (word) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true }); await failedAt(site, me, p.id, app.id, h.model, g.born('never')); return; } }
    if (role && !via.got) { const word = never(role); if (word) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true }); await failedAt(site, me, p.id, app.id, h.model, g.born('never')); return; } }
    // a run of a loop whose writer turned its notebook on: this app is told what it wrote down on the last one, where no agent's notebook is told (apps/7694826.js)
    const ledger = me.viaLoop && me.loopTag && String(p.hashtag).toLowerCase() === String(me.loopTag).toLowerCase() && !offRecord && !(notebook && notebook.on) && !via.rank && !via.flow && !via.team && !via.teamSaid ? await agents.loopBook(me, p.id, app.id, { among: via.together ? via.together.size : 0, standsFor: [...(via.tried || [])][0] }).catch(() => null) : null;
    const book = ledger && ledger.on ? { ...ledger, text: never(ledger.text) ? '' : ledger.text } : null;
    const told = await toldFor(site, me, p, say(p.body), g, agent, [...talk.ids, ...tree.ids], payer);
    spoken.beside.push(...told.ids, ...(notebook ? notebook.from : []));
    for (const id of told.ids) threadIds.add(id);
    for (const id of via.teamIds || []) threadIds.add(id);      // a team's lead may point to each part's answer
    const question = skill('ShowAnAIAllANoteAsks', { role, review: arenaSaid, note: p.hashtag, member: me.handle, words: say(p.body).slice(0, 8000), memory: tmSaid, thread: heard.say(seenAgain.said), tree: tree.text, together: via.teamSaid || '',
      loop: [me.loopTold, book ? agentRules.loopText(book) : ''].filter(Boolean).join('\n\n'),      // a loop's run: the ledger's numbers where its writer may read them, and what Mench does with the answer (server.js, loopRun)
      files: shown.said.map(x => '- ' + x).join('\n'), 'tree shows': tree.files.length > 0, ...nearOf(around), context: told.text || '' });
    // The apps its writer connected, when the post names one (acts.js): the model may read through the connection at once,
    // in rounds, and propose what would change something, which its member approves on the answer. Only for a post a person
    // wrote signed in on the site: one written through an API key, an agent or a loop is answered as any post is, and told
    // nothing of the connection. What every round took is added up: the member's key paid for each.
    const by = await modelUser(site, app, h.model, h.key);
    // the web: for an administrator's answers, for now, at their own key's cost
    const web = !!(app.service && app.service.web && me.admin && !via.batch);
    // its maker's own sandbox, where the post references @CodeSandbox and the ledger places the app under it: any member's, at
    // their own key's cost
    const code = !!(via.code && app.service && app.service.code && !via.batch && (await sandboxOf()).has(app.id));
    let through = null;
    // what the member chose for every answer (harness.js): how long, how hard a model thinks, how long it is waited for,
    // whether it is asked once more, and what it may do through a connection (@AIActions)
    const chose = await harnessOf(me, p.id).catch(() => ({})), asking = harness.asking(chose), askedList = via.rank ? [] : askedSays(offAsk, app, me, { web }), askedToldRule = askedRule(askedList, me);      // and what the note itself asks: its commands
    // (told their connections, @AIConnectionsLine: in a post its writer alone reads, a connection it does not name may be opened)
    if (acts && !me.viaKey && !me.viaLoop && !via.batch && chose.actions !== 'off') { try { through = await acts.acting(me, via.actPost || p, { model: by.handle, signs: Sx('SayProposedByOnMenchAskedBy7rmd', "Proposed by {} on Mench, asked by {}", '@' + by.handle, '@' + me.handle), readOnly: chose.actions === 'read', among: agent ? await agents.usesOf(agent) : null,
        open: chose.line && told.line && !offRecord ? { reads: !besides.open && besides.who.length === 1 && besides.who[0] === N(me.id) } : null }); } catch (e) { through = null; log('[ai] the connections #' + p.hashtag + ' names could not be read: ' + String(e && e.message).slice(0, 160)); } }
    // what this answer is taken to cost, at this version's price, counts against the member's budgets until it is written
    const f = await fields(), shape = shapeOf(me, say(p.body), { tree, files: [...before, ...files], thread: talk.depth, through: !!(through && through.conns), extra: Math.min(told.chars, 60000) + heard.chars, asks: await askedBy(p.id) });      // (how heavy a post is, is said by the connections it names: one a model may open besides does not make it heavier)
    // the limit an agent's maker set on it: past it, it answers nobody
    if (!via.got && agent) { const past = await agentPast(agent).catch(() => null); if (past) {
      last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: past, guard: true }); await failedAt(site, me, p.id, app.id, h.model, agentRules.BORN.limit);
      log('[ai] #' + p.hashtag + ' was not answered as agent ' + agent.id + ': past the limit its maker set'); return; } }
    // the member's limit on this app or this model (AI Settings): past it, neither is asked, and they are told (their own key: a shared one answers under its workspace's budgets)
    if (!via.got && !h.shared) { const over = await overLimit(me, f, app.id, by.id);
      if (over) { const B = harness.BORN, born = over.kind === 'app' ? B.appBudget : B.modelBudget;
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.limitSays(over.kind === 'app' ? app.name : await titleOf(app, h.model), over.spent, over.cap, (await titles([born]))[born] || ''), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, born);
        log('[ai] #' + p.hashtag + ' was not asked of @' + app.handle + ' for member ' + me.id + ': past their limit on the ' + over.kind);
        return; } }
    { const at = await listPrice(f, by.id), cost = route.costOf(at, shape.est), own = via.got ? null : h.shared ? (await harnessOf(h.shared.workspace)).answer : chose.answer, noted = !!(chose.inNote && chose.inNote.answer), cap = via.got ? null : h.shared && noted ? Math.min(own || Infinity, chose.answer) : own;      // a shared key answers under its workspace's budget for one answer, and under what the note itself says where that is less
      // the member's budget for one answer (@AIBudgetAnswer): a model that would cost more is not asked
      if (cap && cost && cost > cap) {
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.capSays(await titleOf(app, h.model), cost, cap, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '', noted && cap === chose.answer), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, harness.BORN.answerCap);
        log('[ai] #' + p.hashtag + ' was not asked of @' + app.handle + ' for member ' + me.id + ': over their budget for one answer');
        return;
      }
      if (agent) air.ids.push(agent.id);                        // what is in the air counts against the agent's limit too
      if (cost) { air.cost = cost; for (const id of air.ids) flying.set(id, (flying.get(id) || 0) + cost); } }
    // the masks (guard.js): what is sent holds a stand-in for what the member masks; what comes back has each put back
    const sending = g.mask.out(question);
    // a reply is told to go on with its conversation; and where that holds a picture or a video an AI made, by an app that makes them, to make another only where the reply asks for one
    const makes = app.service.draws || app.service.films ? await madeIn(before) : [], goOn = [talk.depth && !via.rank && skill('GoOnWithAConversation', { about: (talk.notes[talk.notes.length - 1] || {}).idea }),
      makes.length && !via.rank && skill('MakeOnlyWhatAReplyAsksFor', { made: makes.map(f => '@' + f.handle).join(', '), pictures: app.service.draws ? MOST_PICTURES : '', videos: app.service.films ? MOST_VIDEOS : '' })];
    // @Batch: the question goes to the maker's batch service, and a hidden link at the post (@BatchRun: the member at the
    // post, its number the app, its value the model and the maker's name for the batch) says it is there. The answer is
    // written when the batch comes back, by this same function, handed what came back (via.got).
    if (via.batch && !via.got) {
      const type = (await idsOf(q, [harness.BORN.batchRun]))[harness.BORN.batchRun];
      const sent = type && app.service.batch ? await app.service.batch.submit(h.key, h.model, [rules(app, h.model, me, m, offAsk.seconds), ...goOn, harness.lengthRule(chose.length), askedToldRule].filter(Boolean).join('\n\n'), [{ text: sending }, ...seenAgain.parts, ...shown.parts]) : { error: Sx('SayCannotBeSentABatchFromHereYet0vtz', "{} cannot be sent a batch from here yet", app.service.who) };
      const shut = [...(await readers.limitsOf([...spoken.asked, ...spoken.beside])).values()].some(Boolean);      // told a note not everyone may read: said, for the answer to go by when it is written
      if (sent.error) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: sent.error, ...(sent.trouble ? { trouble: sent.trouble } : {}) }); log('[ai] #' + p.hashtag + ' was not sent to the batch service of ' + app.service.who + ' for member ' + me.id); return; }
      await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, type, me.id, p.id, app.id, h.model + ' ' + sent.id + (g.mask.mark() || shut ? '~' + g.mask.mark() : '') + (shut ? '~shut' : '')]);
      last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), batch: true, note: harness.sentSays(app.service.who) });
      log('[ai] #' + p.hashtag + ' was sent to the batch service of ' + app.service.who + ' (' + h.model + '), for member ' + me.id);
      return;
    }
    let got = null, spent = null, lost = null, rounds = 0, retried = false;      // lost: what a first asking took that came to nothing
    air.read();      // what it is told is read: its turn goes to the next answer in line, and none is held while its maker answers
    const began = Date.now();
    for (;;) {
      // an answer that acts is asked round after round: the rules and the question stay the same and are marked for the
      // maker's cache (where it keeps one on request), and what its actions found so far follows as a part of its own
      const said = through ? g.mask.out(through.said()) : '', fixed = [{ text: sending }, ...seenAgain.parts, ...shown.parts];
      if (through) fixed[fixed.length - 1] = { ...fixed[fixed.length - 1], cache: true };      // the mark goes on the last part that stays the same, so what the post shows is kept with it
      const askIt = () => app.service.ask(h.key, h.model, [rules(app, h.model, me, m, offAsk.seconds), ...goOn, web && skill('SearchTheWebForWhatIsCurrent'), code && skill('RunCodeToBeExact'), via.rank && !via.got && RANK_RULE[via.rank.step](via.rank), !via.rank && harness.lengthRule(chose.length), askedToldRule, through && g.mask.out(through.rules)].filter(Boolean).join('\n\n'), said ? [...fixed, { text: said }] : fixed, { web, cache: !!through, code, ...asking });
      got = via.got ? via.got : await askIt();
      // @AIRetry: an app that could not be reached, took too long or took no more requests just then is asked once more,
      // once for an answer, and never once something was read through a connection
      if (!via.got && chose.retry && !retried && !spent && !rounds && harness.retries(got)) {
        retried = true; log('[ai] @' + app.handle + ' is asked once more for #' + p.hashtag + ', for member ' + me.id + ': ' + (got.how || 'no answer'));
        lost = got.used || null; await wait(harness.RETRY_WAIT); got = await askIt();
      }
      if (!through) break;
      if (got.error) {      // it stopped part way: what the rounds before it took is still said, on an answer that says so
        if (spent) spent = plusUsed(spent, got.used);
        if (spent) got = { text: JSON.stringify({ title: Sx('SayStoppedAnsweringBeforeItHadFinished995z', "{} stopped answering before it had finished", app.service.who), summary: Sx('SayItReadThroughYourConnectionForRoundsAndThenS42mm', "It read through your connection for {} rounds and then stopped answering: {}. Nothing was changed. Ask again.", rounds, String(got.error).slice(0, 300)) }), used: null };
        break;
      }
      if (got.used) spent = plusUsed(spent, got.used);
      const wants = through.wants(got.text);
      if (!wants) break;
      rounds++;
      await through.round(g.mask.on ? g.mask.backIn(wants) : wants);
    }
    if (through && spent && !got.error) got.used = spent;
    if (lost) got.used = plusUsed(lost, got.used);
    const seconds = via.got ? 0 : Math.max(0.1, Math.round((Date.now() - began) / 100) / 10);      // how long the answer took to come, every round included; a batch says its own wait
    // an app that was asked and did not answer leaves a link of the hidden type @FailedAnswer at the post: the member at
    // the post, its number the app, its value the model and the kind of trouble. Never the service's own words
    const failed = async kind => failedAt(site, me, p.id, app.id, h.model, kind, got.used ? { used: got.used, cost: await costNow(f, by.id, got.used).catch(() => null) } : null, payer);
    const called = () => titleOf(app, h.model);      // what this version is called on the ledger
    if (got.error) {
      const gone = await withdrawn(app, h.key, h.model, got);
      if (gone) got.error = gone.instead ? Sx('SayNoLongerOffersItOffersChooseItOrAnotherModel24w3', "{} no longer offers {}. It offers {}: choose it, or another model, for this connection", app.service.who, h.model, gone.instead) : Sx('SayNoLongerOffersChooseAnotherModelForThisConne83gz', "{} no longer offers {}. Choose another model for this connection", app.service.who, h.model);
      last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: got.error, ...(got.trouble ? { trouble: got.trouble } : {}) }); log('[ai] @' + app.handle + ' did not answer #' + p.hashtag + ' for member ' + me.id + (gone ? ': its model is offered no more' : got.how ? ': ' + got.how : ''));
      await failed(gone ? 'gone' : got.trouble || 'error');
      // @AIFallback: another app the member connected answers in its place, the one the rules choose among the rest. Not
      // once something was read through a connection, and not in place of an app the same post asks anyway.
      if (via.fallback && !spent) {
        const tried = new Set([...(via.tried || []), app.id]), r = route.choose(await candidates(me, f, new Set([...tried, ...(via.together || [])]), me.viaKey || me.viaLoop ? null : await sharedFor(me, spaces)), { policy: via.policy || 'balanced', weight: shape.w.weight, need: shape.need, est: shape.est, cap: chose.answer });
        if (r && r.pick && !(await sharedStop(r.pick.h, f))) {
          log('[ai] @' + r.pick.the.handle + ' (' + r.pick.name + ') answers #' + p.hashtag + ' in place of @' + app.handle + ', for member ' + me.id);
          return answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { ...via, tried, fell: via.fell || { from: await called(), trouble: got.trouble || '' } } });
        }
      }
      return;
    }
    let plan = planOf(got.text);
    if (!plan.title && !plan.summary) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: Sx('SaySentBackAnEmptyAnswer6ylp', "{} sent back an empty answer", app.service.who) }); await failed('empty'); return; }
    // Guardrails (guard.js). The masks: each stand-in for an address, a number or a word is put back, so the answer reads
    // as if nothing was hidden. For a batch only when what would be masked now is what was masked when it was sent (the
    // mark on its link): otherwise its stand-ins stay, since which stood for what can no longer be said for sure.
    if (g.mask.on && (!via.got || (via.mark || '') === g.mask.mark())) plan = g.mask.backIn(plan);
    // An answer that holds a word its member never wants in one is held back: in its place the answer says which word.
    // What it took is counted as for any answer, and nothing it asked to be drawn is made.
    let held = '';
    if (g.set.neverAnswer.length) {
      held = guardRules.holds([plan.title, plan.summary, ...plan.ideas.flatMap(x => [x.title, x.text]), ...plan.pictures.map(x => x.caption), ...plan.videos.map(x => x.caption)].join('\n'), g.set.neverAnswer);
      if (held) { plan = { ...plan, title: harness.heldTitle(await called()), summary: harness.heldSays(held, g.field('neverAnswer')), ideas: [], pictures: [], videos: [] }; log('[ai] an answer of @' + app.handle + ' to #' + p.hashtag + ' was held back for member ' + me.id + ': it holds a word they never want in one'); }
    }

    // from here on the answer is written: to the note as it stands now, under the limits it has now
    const stands = await standsNow(p, me, m, { told: via.got ? {} : spoken, past: via.past }); keep = stands.keep; limited = keep.length > 0;

    // A ranking (rank.js). The model that goes first lists the things: each is made a user, or found again, before a word
    // is written, and its post is the list alone. A model that ranks has its order written under its answer, a line for
    // each thing: the user, a space, its place. The sum-up has the places by average written under it. An answer that
    // was held back writes none of it.
    const rk = via.rank && !held && f.rank && f.things ? via.rank : null;
    const readBack = g.mask.on && (!via.got || (via.mark || '') === g.mask.mark()) ? g.mask.back(String(got.text || '')) : String(got.text || '');
    let rankList = null, rankLines = [];
    if (rk && rk.step === 'list') {
      const things = rk.given ? [] : ranking.thingsOf(readBack);
      // (things the post references already are the set: what the model wrote says what the post tells of each, and nothing is made)
      if (rk.given) { const all = ranking.factsFor(readBack, rk.given), things = all.filter(t => t.ranked !== false); rankList = { things, made: 0, found: things.length, left: all.filter(t => t.ranked === false) }; }      // (a user the post references beside its things, the shop that sells them say, is left out of the set)
      if (things.length > 1) {
        try { rankList = await thingsMade(site, me, by, p, things); } catch (e) { rankList = null; if (e instanceof Say) last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: e.message }); log('[ai] the things #' + p.hashtag + ' asks to rank were not put on the ledger: ' + String(e && e.message || e).slice(0, 160)); }
        if (rankList && rankList.things.length < 2) rankList = null;
      }
      if (rankList) {
        plan = { ...plan, ideas: [], pictures: [], videos: [] };
        rankLines = ['@' + f.things.handle + ' ' + harness.rankListSays(rankList.things.length, rankList.made, rankList.found), ...rankList.things.map(t => '@' + t.handle + (t.facts ? ' ' + t.facts : '')),
          '@' + f.rank.handle + ' ' + harness.rankLeadSays(rk.why, await called(), rk.why === 'chosen' ? rk.field : rk.asked),
          ...(rankList.left || []).map(t => '@' + t.handle + ' ' + harness.rankLeftSays())];      // (after @AIRanking, which closes the list: a user left out is referenced, and is not one of its things)
      } else rankLines = ['@' + f.rank.handle + ' ' + harness.rankNothingSays()];
    } else if (rk && rk.step === 'rank') {
      const order = ranking.ranksOf(readBack, rk.things.map(t => t.handle), Object.fromEntries(rk.things.map(t => [t.handle, t.name])));
      rankLines = order.length > 1 ? [...order.map(x => '@' + x.handle + ' ' + x.n), '@' + f.rank.handle + ' ' + harness.rankSays(order.length, rk.things.length, rk.list)] : ['@' + f.rank.handle + ' ' + harness.rankNoneSays(rk.list)];
    } else if (rk && rk.step === 'sum') {
      const placed = rk.table.things.filter(t => t.place !== null);
      rankLines = [...placed.map(t => '@' + t.handle + ' ' + harness.rankPlaceSays(t.place, placed.length, ranking.meanSays(t.mean), t.count)), '@' + f.rank.handle + ' ' + harness.rankSumSays(rk.table.columns.length, rk.table.things.length, rk.list)];
    }
    // what the answer may point to: the users and posts it was shown, and those that are open to everyone
    // (the users an answer is measured by are the platform's to reference, not the AI's: in its own words they stay words)
    const mine = measured(f);
    for (const k of Object.values(told.kinds || {})) mine.push(k.id);
    for (const u of Object.values(g.set.users)) mine.push(u.id);
    for (const u of billed) mine.push(u.id);
    const ok = { marks: new Set(AI_LINKS.map(id => m.mark(id)).filter(Boolean)), settings: new Set([...await settings(), ...mine]), posts: threadIds, answered: N(p.id), reply: m.mark(REPLY) };
    // a line of the model's that only says it replies to the post it answers says nothing a reader needs: the lead replies to it
    const wiring = new RegExp('^[ \\t]*[-+!?:;.,|=_~^*]?#' + p.hashtag + '[ \\t]*$', 'gim'), unwired = t => String(t || '').replace(wiring, '').replace(/^\n+/, '');
    // Every post of the answer names the member who asked, so each can be traced on its own wherever it is met. On a
    // limited answer that line is an Admin User link, which is also what lets the member read it; and every post keeps
    // the limits of the post that asked.
    const ask = peopleLines(me, h, limited, m), rest = keep.join('\n');
    // Every post written in a run a loop set off answers that loop in a public reply, wherever else it stands: an idea of
    // the answer, or an answer to a step of the loop's tree
    const loopTag = await loopNow(me), loopBack = loopTag ? m.mark(REPLY) + loopTag : '';
    const writeOne = async (title, text, tail, more) => {
      const budget = { left: MOST_REFS };
      const head = (await protocol(unwired(title), ok, { left: 0 })).replace(/\n/g, ' '), body = await protocol(unwired(text), ok, budget);
      const back = loopBack && !String(tail || '').toLowerCase().split('\n').includes(loopBack.toLowerCase()) ? loopBack : '';
      const full = [head, body, tail, back, ask, rest, more].filter(x => x && x.trim()).join('\n');
      // Two versions asked the same thing often title an idea alike, and both look for a free hashtag at the same moment:
      // the one that finds it taken by the time it writes looks again.
      const base = pub.intentTag(head + '\n' + body, head).base;
      for (let turn = 0; ; turn++) {
        try { return await writing.run(async () => {
          if (halt.at) return new Promise(() => {});      // the server is stopping and has begun to note what is still out (cutShort): this answer is noted with the rest and asked again, never written as well
          halt.writing++;
          try { return await pub.publish(wpool, wq, { site, me: { id: by.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(wq, base), language: plan.language || undefined }); } finally { halt.writing--; } }); }      // a limited answer is named at random, as a limited post is: a hashtag made from its title would tell what was asked      // its language is referenced when it is not English
        catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
      }
    };
    // The pictures and video it asked for: made with the member's own key by the service's own models (the first on the
    // app's list of image or video models on the ledger that the key can use), kept like a member's file, and written on
    // the ledger as a user of its own by this version. Each is referenced on a line of its own in the post it belongs to,
    // its caption the rest of the line, so it shows to everyone who can read that post. What each is taken to cost is
    // added to the answer's: the model that made it is priced on the ledger (@ImagePrice a picture, @VideoPrice a
    // second, or by the token for a picture model priced that way, from the tokens the service reported).
    // what the text costs a million tokens: the version's prices, and for an answer that came through a batch the share of them its maker charges for one
    const listed = await priceOf(f, by.id), cut = via.batch && via.got ? via.batch : 1;
    const textPrice = listed && cut !== 1 ? { ...listed, ...Object.fromEntries(['input', 'output', 'cached', 'wrote'].filter(k => listed[k] !== undefined).map(k => [k, listed[k] * cut])) } : listed;
    const many = plan.ideas.length > 1, pics = new Map(), drawn = [], spentOn = [], missed = [];      // pics: idea index (-1 the lead) → the lines that reference its pictures and video
    const wanted = [...plan.pictures.map(x => ({ ...x, kind: 'image' })), ...(plan.videos || []).map(x => ({ ...x, kind: 'video' }))], chosen = {};
    const go = [];
    // @AIMedia: where the member chose that no video, or neither, is made, what the answer asked for is not made, and it says so
    const mediaField = chose.media && chose.media !== 'all' && wanted.length ? (await titles([harness.BORN.media]).catch(() => ({})))[harness.BORN.media] || '' : '';
    for (const x of wanted) {
      const can = x.kind === 'video' ? app.service.films : app.service.draws, what = x.kind === 'video' ? 'video' : 'pictures';
      if (chose.media === 'none' || (chose.media === 'pictures' && x.kind === 'video')) { missed.push(harness.mediaSays(mediaField, x.kind === 'video').replace(/\.$/, '')); continue; }
      if (!can || !keepFile) { missed.push(app.service.who + ' does not make ' + what + ' here'); continue; }
      if (!chosen[x.kind]) {
        const list = await mediaOf(app, x.kind);
        let model = ''; try { model = await app.service.pickMedia(h.key, x.kind, list.map(v => v.model)); } catch (e) { model = ''; }
        const user = list.find(v => v.model === model) || null;
        chosen[x.kind] = { model, user, price: user ? await priceOf(f, user.id) : null };
      }
      const c = chosen[x.kind];
      if (!c.model) { missed.push('Your ' + app.service.who + ' key offers no model that makes ' + what); continue; }
      go.push({ ...x, ...c });
    }
    const results = await Promise.all(go.map(async x => {
      // one that changes a picture or a video of the conversation, or goes on from it, is handed that very one
      const from = x.from ? makes.find(f => f.handle.toLowerCase() === x.from.toLowerCase()) : null, src = from ? await fileOnce('read:' + from.url + ':' + 100 * MB, () => media.read(from.url, 100 * MB)).catch(() => null) : null;
      const of = src && src.bytes ? { kind: from.kind, bytes: src.bytes, type: src.type, change: g.mask.out(x.change), extend: g.mask.out(x.extend) } : null;
      let r = null;
      try { r = x.kind === 'video' ? await app.service.film(h.key, g.mask.out(x.prompt), x.model, offAsk.seconds || x.seconds, of) : await app.service.draw(h.key, g.mask.out(x.prompt), x.model, of); } catch (e) { r = null; }
      if (!r || !r.bytes) return { ...x, error: (r && r.error) || (x.kind === 'video' ? Sx('SayTheVideoCouldNotBeMade', "The video could not be made") : Sx('SayThePictureCouldNotBeMade', "The picture could not be made")) };
      // what it cost is counted once it is made, kept or not: the member's key paid for it
      const use = x.kind === 'video' ? { seconds: Math.round(N(r.seconds) * 10) / 10 } : r.used ? { ...r.used, images: 1 } : { images: 1 };
      const as = r.model === x.model ? null : (await mediaOf(app, x.kind)).find(v => v.model === r.model);      // (another of its maker's models did it: at that one's price)
      spentOn.push({ kind: x.kind, use, price: r.model === x.model ? x.price : as ? await priceOf(f, as.id) : null });
      try { return { ...x, file: await keepFile(site, by, r.bytes, limited) }; } catch (e) { return { ...x, error: x.kind === 'video' ? Sx('SayTheVideoWasMadeButCouldNotBeKept', "The video was made but could not be kept") : Sx('SayThePictureWasMadeButCouldNotBeKept', "The picture was made but could not be kept") }; }
    }));
    for (const x of results) {
      if (!x.file) { missed.push(x.error); log('[ai] a ' + x.kind + ' for an answer to #' + p.hashtag + ' was not made: ' + x.error); continue; }
      const at = many && x.idea >= 0 && x.idea < plan.ideas.length ? x.idea : -1;
      pics.set(at, [...(pics.get(at) || []), '@' + x.file.handle + (x.caption ? ' ' + x.caption : '')]); drawn.push(x);
    }
    const picsOf = at => (pics.get(at) || []).join('\n');
    // one idea or none: the answer is one post. More: each idea is a post of its own, and the lead leads on to them, in order.
    const made = [];
    if (many) for (const [i, idea] of plan.ideas.entries()) made.push(await writeOne(idea.title || idea.text.split('\n')[0], idea.title ? idea.text : idea.text.split('\n').slice(1).join('\n'), '', picsOf(i)));
    const only = !many && plan.ideas[0] ? plan.ideas[0] : null;
    const leadText = [plan.summary, only && only.text !== plan.summary ? (only.title && only.title !== plan.title ? only.title + '\n' : '') + only.text : ''].filter(Boolean).join('\n\n');
    const tail = [stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', ...made.map(x => m.mark(NEXT) + x.hashtag)].filter(Boolean).join('\n');
    // the lead ends with what the whole answer took: the tokens the service counted, and their cost where the version is priced
    if (got.used && got.used.searches) { const p = await searchPrice(f); spentOn.push({ kind: 'search', use: { searches: got.used.searches }, price: p }); }
    let took = [];
    try { took = tally(f, { used: got.used, price: textPrice }, spentOn); } catch (e) { log('[ai] what an answer to #' + p.hashtag + ' took could not be worked out: ' + e.message); }
    // what it proposed through a connection: a line of the lead for each, which references @PMSActions; kept, a private value, once the lead is written
    const proposes = through && through.proposed() ? await through.lines().catch(() => []) : [];
    // What the harness decided for this answer, said on it as a post says anything: a reference with its reason after it.
    // @Auto with why this model was chosen; @AIFallback with what it stands in for; a budget that is spent, or one this
    // answer took past four fifths. Each is a mention with a value on the ledger, like the counts above them.
    const said = [];
    try {
      if (via.auto && f.auto) said.push('@' + f.auto.handle + ' ' + via.auto);
      if (via.team && f.team) said.push('@' + f.team.handle + ' ' + via.team);
      if (via.flow && f.flow) said.push('@' + f.flow.handle + ' ' + via.flow);
      if (via.fell && f.fell) said.push('@' + f.fell.handle + ' ' + harness.fellSays(via.fell.from, via.fell.trouble, await called()));
      if (seconds > 0 && f.time) said.push('@' + f.time.handle + ' ' + seconds);
      if (rounds > 0 && f.rounds) said.push('@' + f.rounds.handle + ' ' + rounds);
      if (got.used && got.used.runs && f.runs) said.push('@' + f.runs.handle + ' ' + got.used.runs);      // how many times it ran code in its maker's sandbox
      if (via.code && !code && f.sandbox) said.push('@' + f.sandbox.handle + ' ' + (via.batch ? harness.sandboxBatchSays() : harness.sandboxNoneSays(app.service.who || app.name)));
      said.push(...brief.lines(told));
      if (told.line && told.line.n) { const lf = (await idsOf(q, [harness.BORN.line]))[harness.BORN.line], [lu] = lf ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [lf]) : []; if (lu) said.push('@' + lu.handle + ' ' + told.line.n); }      // told its member's connections, in a line for each: how many, said as every kind told is (which ones is theirs to see, in Sources)
      if (agent) said.push('@' + agent.handle + ' ' + Sx('SayAnsweredAsThisAgentWhichMade3v03', "answered as this agent, which @{} made", me.handle));      // an answer written as a custom agent names it: a reply to it is answered as the agent again
      for (const c of (offAsk.all || []).filter(x => !via.rank && x.asks !== 'offrecord' && (x.of || askedList.some(y => y.id === x.id)))) said.push('@' + c.handle + ' ' + Sx('SayAnsweredThisWayBecauseTheNoteAsksForIt2pnv', "answered this way because the note asks for it"));      // what the note asked of the answer is said on it: whoever reads an answer that only argues against knows that it was asked to
      if (offRecord && offAsk.handles && offAsk.handles.offrecord) said.push('@' + offAsk.handles.offrecord + ' ' + harness.offRecordSays());      // asked off the record: said on the answer, as every choice made for it is
      if (tmUsed.length && tm && tm.at[threads.BORN.feature]) { const [tu] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [tm.at[threads.BORN.feature]]);      // what it was told of its conversation, said as every kind told is
        if (tu) said.push('@' + tu.handle + ' ' + Sx('SayToldWhatItsMemberKeepsOfThisConversation2q9f', "told what its member keeps of this conversation: {}", [tm.memory && tmUsed.some(x => x.id === tm.memory.id) ? Sx('SayItsSummary1c1e', "its summary") : '', tmUsed.length - (tm.memory && tmUsed.some(x => x.id === tm.memory.id) ? 1 : 0) > 0 ? Sx('SayPinnedNotes60dp', "{} pinned notes", tmUsed.length - (tm.memory && tmUsed.some(x => x.id === tm.memory.id) ? 1 : 0)) : ''].filter(Boolean).join(', '))); }
      for (const u of billed) said.push('@' + u.handle + ' ' + BILLED);      // who this answer is for: what AI Usage splits costs by
      { const what = guard.masked(g.set, g.mask.counts()); if (what && g.set.users.mask) said.push('@' + g.set.users.mask.handle + ' ' + harness.maskSays(app.service.who, what)); }
      if (held && g.set.users.neverAnswer) said.push('@' + g.set.users.neverAnswer.handle + ' ' + harness.heldLine(held));
      if (via.batch && via.got && f.batch) said.push('@' + f.batch.handle + ' ' + harness.batchSays(app.service.who, via.batch, Date.now() - (via.since || Date.now())));
      if (via.over && f.overCap) said.push('@' + f.overCap.handle + ' ' + harness.overSays(via.over.b, await called()));
      const set = await harnessOf(me);
      const lim = payer === me.id ? await limitsOf(me) : null, limited = !!lim && (!!lim.apps.get(app.id) || !!lim.models.get(N(by.id)));
      if (!via.over && payer === me.id && (set.day || set.week || set.month || limited)) {
        const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, line = usd ? took.find(t => t.startsWith('@' + usd.handle + ' ')) : null, cost = line ? N(line.slice(usd.handle.length + 2)) || 0 : 0;
        paid.delete(me.id); eachPaid.delete(me.id); const before = await paidBy(me, f);
        for (const [k, cap, to] of [['day', set.day, f.dayCap], ['week', set.week, f.weekCap], ['month', set.month, f.monthCap]]) if (cap && to && cost > 0 && before[k] < cap * 0.8 && before[k] + cost >= cap * 0.8) said.push('@' + to.handle + ' ' + harness.nearSays(k, before[k] + cost, cap));
        // spend alerts (@AISpendAlerts; AI Settings): an email for each share the member chose that this answer passed, of a budget or of a limit on this app or this model
        if (cost > 0 && set.alerts && set.alerts.length && alert) {
          const each = limited ? await paidEach(me, f) : null, rows = [];
          const passed = (what, which, was, cap) => { for (const share of set.alerts) if (cap && was < cap * share && was + cost >= cap * share) rows.push({ what, which, share, spent: was + cost, cap }); };
          const name = async u => u ? ((await q(`SELECT name FROM mench.users WHERE id = $1`, [u.id]))[0] || {}).name || u.handle : '';
          for (const [k, cap, to] of [['day', set.day, f.dayCap], ['week', set.week, f.weekCap], ['month', set.month, f.monthCap]]) if (cap && to) passed(await name(to), k, before[k], cap);
          if (each && lim.apps.get(app.id)) passed(app.name, 'month', each.apps.get(app.id) || 0, lim.apps.get(app.id));
          if (each && lim.models.get(N(by.id))) passed(await titleOf(app, h.model), 'month', each.models.get(N(by.id)) || 0, lim.models.get(N(by.id)));
          if (rows.length) { rows.sort((x, y) => y.share - x.share); Promise.resolve(alert(site, me, rows)).catch(e => log('[ai] the spend alert for member ' + me.id + ' was not sent: ' + String(e && e.message).slice(0, 160))); }
        }
      }
    } catch (e) { log('[ai] what the harness decided for an answer to #' + p.hashtag + ' could not be said: ' + String(e && e.message).slice(0, 160)); }
    const done = await writeOne(plan.title || plan.summary.split('\n')[0], leadText, tail, [picsOf(-1), ...proposes, ...rankLines, ...took, ...said].filter(Boolean).join('\n'));
    air.written = true;      // the answer stands on the ledger: a server that stops from here on does not note it as cut off (cutShort)
    // what it was told is noted at each of those posts, with the characters told and what they cost at this model's input
    // price where that is in US dollars: what Context Hub adds up (apps/7694814.js). An answer stands whether or not this is written.
    try { const usd = f.usd && textPrice && textPrice.input !== undefined && textPrice.currency === N(f.usd.id); await hub.toldAt(site, me, done, tmUsed.length ? { ...told, used: { ...(told.used || {}), thread: tmUsed } } : told, usd ? textPrice.input : null); }
    catch (e) { log('[ai] what #' + done.hashtag + ' was told could not be noted: ' + String(e && e.message).slice(0, 160)); }
    // an agent that keeps a notebook: the one this answer handed back stands from now on, kept as a post by the version that wrote it
    if (book && plan.notebook) agents.loopKeep(site, me, { id: N(p.id), hashtag: p.hashtag }, app.id, plan.notebook, { app, h, model: h.model }, { was: book.text, among: via.together ? via.together.size : 0 }).catch(e => log('[ai] the notebook of loop #' + p.hashtag + ' was not kept: ' + String(e && e.message).slice(0, 160)));
    if (agent && notebook && notebook.on && plan.notebook) agents.noteKeep(site, me, agent, plan.notebook, { app, h, model: h.model }, { had: notebook.from, id: p.id, closed: limited }).catch(e => log('[ai] the notebook of @' + agent.handle + ' was not kept: ' + String(e && e.message).slice(0, 160)));
    // the thread memory is written again where it is due: after the answer, and never waited for by it
    if (tm && tmDoer) threadKeep(site, me, done, tm, tmDoer, heard.chars + say(p.body).length + leadText.length + plan.ideas.reduce((a, x) => a + x.title.length + x.text.length, 0)).catch(e => log('[ai] the thread memory of #' + p.hashtag + ' was not written: ' + String(e && e.message).slice(0, 160)));
    // @AIAnswerEmail: where the member chose so, one email for a post of theirs that is answered: the first answer to stand. Not
    // a run of a loop, a part of a team or a workflow, or a ranking. Never waited for by the answer.
    if (chose.email && answered && !me.viaLoop && !via.rank && !via.flow && !via.team && !via.teamSaid && await firstToStand(me, p.id, done.id).catch(() => true))
      Promise.resolve(titleOf(app, h.model)).then(who => answered(site, me, { answer: done.hashtag, title: String(plan.title || '').slice(0, 200), by: who })).catch(e => log('[ai] member ' + me.id + ' was not emailed of an answer: ' + String(e && e.message).slice(0, 160)));
    if (proposes.length) await through.keep(by, done);
    if (rankList) done.things = rankList.things;            // the list of a ranking hands its things to the run (rankRun)
    last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), post: done.hashtag, ideas: made.length, shaped: plan.shaped, used: got.used || undefined,
      pictures: drawn.filter(x => x.kind === 'image').length || undefined, videos: drawn.filter(x => x.kind === 'video').length || undefined, missed: [...new Set(missed)].join('. ') || undefined });
    log('[ai] @' + by.handle + ' answered #' + p.hashtag + ' as #' + done.hashtag + ' with ' + made.length + ' idea posts' + (limited ? ', keeping its ' + keep.length + ' limits' : '') + (shown.parts.length ? ', having seen ' + shown.parts.length + ' pictures or videos' : '') + (tree.posts ? ', shown the ' + tree.posts + ' posts of its tree' : '') + ', asked by member ' + me.id);
    return done;
  }

  // @AllPhotoAgents and @AllVideoAgents. The post itself says what to make: its words, without the lines that only reference
  // users or posts. Each connected app that makes pictures (or video) makes one with the member's own key, by the first model on
  // the app's list of image (or video) models on the ledger that the key can use, as an answer's own pictures are made. Each
  // writes one reply, by the user that stands for that model (by the app itself when the ledger does not list the model): the
  // words it was made from as its title, the picture or video on a line of its own, the member who asked, the limits of the post
  // that asked, and what it took.
  // `agent`: @AllPhotoAgents or @AllVideoAgents, which the note references. Where the note is a reply, what it answers goes with
  // it: "draw this" under an idea says nothing by itself. (A reply to a picture or a video an AI made is answered like any
  // other, by the app that made it, which makes another where the reply asks for one: answerNow.)
  // Under way like an answer is, and noted at the note where nothing comes of it, so its writer sees which is missing and can
  // ask for it once more. One a restart cuts off is not made again by itself: it may have been made and paid for already.
  async function make(site, me, p, app, h, kind, more) {
    const mine = { site, me, post: p, app, model: '', at: Date.now(), once: true, plain: false }; underWay.add(mine);
    try { return await makeNow(site, me, p, app, h, kind, more, mine); } catch (e) { await failedAt(site, me, p.id, app.id, mine.model, 'error'); throw e; } finally { underWay.delete(mine); }
  }
  async function makeNow(site, me, p, app, h, kind, { m, keep, agent = null }, mine) {
    let limited = keep.length > 0; const what = kind === 'video' ? 'video' : 'picture', k = me.id + ':' + app.id;
    const fail = async (error, trouble) => { last.set(k, { ok: false, at: Date.now(), error, ...(trouble ? { trouble } : {}) }); await failedAt(site, me, p.id, app.id, mine.model, trouble || 'error'); log('[ai] @' + app.handle + ' made no ' + what + ' for #' + p.hashtag + ', asked by member ' + me.id + ': ' + error); };
    // a post's own words: without the agent it asks, and without the lines that only reference
    const saidIn = async body => pub.named(String(body || ''), await pub.lookup(q, [body], [])).replace(agent ? new RegExp('[^\\sA-Za-z0-9@#]{0,3}@' + agent.handle + '(?![A-Za-z0-9])', 'gi') : /$^/, ' ').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(l => l && !/^(?:[^\sA-Za-z0-9@#]{0,3}[@#][A-Za-z0-9]+\s*)+$/.test(l)).join('\n').slice(0, 3000).trim();
    const words = await saidIn(p.body);
    if (!words) return fail(kind === 'video' ? Sx('SaySayInTheNoteWhatTheVideoShouldShow', "Say in the note what the video should show") : Sx('SaySayInTheNoteWhatThePictureShouldShow', "Say in the note what the picture should show"));
    const them = await readers.everyone({ id: p.id }), tree = await treeOf(me, p, them), above = await talkOver(me, p, them), over = talks.fit(above.notes.slice(-1)).notes[0], about = over && !over.hidden ? [over.words, ...over.ideas.filter(x => !over.idea || x.hashtag === over.idea).map(x => x.words)].join('\n\n').slice(0, 1500) : '';
    const words0 = skill('MakeWhatANoteDescribes', { words: words.slice(0, tree.text || about ? 1500 : 3000), video: kind === 'video', tree: [about, tree.text].filter(Boolean).join('\n\n') }).slice(0, 3000);      // the tree it starts goes with it, as far as a model that makes pictures takes words
    // Guardrails (guard.js): the words a picture is made from are sent to a model too
    const g = await guardOf(me, await spacesFor(me, p.id)), barred = g.set.never.length ? guardRules.holds(words0, g.set.never) : '';
    if (barred) { await failedAt(site, me, p.id, app.id, '', g.born('never')); last.set(k, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, barred, g.field('never')), guard: true }); return; }
    const prompt = g.mask.out(words0);
    if (!keepFile) return fail(kind === 'video' ? Sx('SayDoesNotMakeVideoHere8tgv', "{} does not make video here", app.service.who) : Sx('SayDoesNotMakePicturesHere033w', "{} does not make pictures here", app.service.who));
    const list = await mediaOf(app, kind);
    let model = ''; try { model = await app.service.pickMedia(h.key, kind, list.map(v => v.model)); } catch (e) { model = ''; }
    mine.model = model;
    if (!model) return fail(kind === 'video' ? Sx('SayYourKeyOffersNoModelThatMakesVideo9wf9', "Your {} key offers no model that makes video", app.service.who) : Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no model that makes pictures", app.service.who));
    const user = list.find(v => v.model === model) || null, f = await fields(), price = user ? await priceOf(f, user.id) : null;
    const seconds = kind === 'video' ? (await askedBy(p.id).catch(() => ({}))).seconds : 0;      // how long the note asks it to be (@VideoLength)
    let r = null; try { r = kind === 'video' ? await app.service.film(h.key, prompt, model, seconds) : await app.service.draw(h.key, prompt, model); } catch (e) { r = null; }
    if (!r || !r.bytes) return fail((r && r.error) || (kind === 'video' ? Sx('SayTheVideoCouldNotBeMade', "The video could not be made") : Sx('SayThePictureCouldNotBeMade', "The picture could not be made")), r && r.trouble);
    // what it cost is counted once it is made, kept or not: the member's key paid for it
    const use = kind === 'video' ? { seconds: Math.round(N(r.seconds) * 10) / 10 } : r.used ? { ...r.used, images: 1 } : { images: 1 };
    const by = user ? { id: user.id, handle: user.handle } : { id: app.id, handle: app.handle };
    const stands = await standsNow(p, me, m, { told: { asked: [...tree.ids, ...above.ids] } }); keep = stands.keep; limited = keep.length > 0;      // under the limits the note has now, and to the name it has now
    let file = null; try { file = await keepFile(site, by, r.bytes, limited); } catch (e) { file = null; }
    if (!file) return fail(kind === 'video' ? Sx('SayTheVideoWasMadeButCouldNotBeKept', "The video was made but could not be kept") : Sx('SayThePictureWasMadeButCouldNotBeKept', "The picture was made but could not be kept"));
    let took = []; try { took = tally(f, { used: null, price: null }, [{ kind, use, price: r.model === model ? price : null }]); } catch (e) { log('[ai] what a ' + what + ' for #' + p.hashtag + ' took could not be worked out: ' + e.message); }
    // the title is the member's own words, written by the model's user: a reference in them stays words
    const ok = { marks: new Set(), settings: new Set(), posts: new Set() };
    const head = (await protocol(words.split('\n')[0].slice(0, 140), ok, { left: 0 })).replace(/\n/g, ' ').trim() || (kind === 'video' ? 'A video' : 'A picture');
    const ask = peopleLines(me, h, limited, m), billed = await billedOf(p.id).catch(() => []);
    const full = [head, '@' + file.handle, stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', ask, keep.join('\n'), ...took, ...billed.map(u => '@' + u.handle + ' ' + BILLED)].filter(x => x && x.trim()).join('\n');
    const base = pub.intentTag(head, head).base;
    let done = null;
    for (let turn = 0; !done; turn++) {
      try { done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(q, base) }); }      // a limited reply is named at random, as a limited post is: its hashtag tells nothing of its words
      catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
    }
    last.set(k, { ok: true, at: Date.now(), post: done.hashtag, ideas: 0, shaped: true, pictures: kind === 'image' ? 1 : undefined, videos: kind === 'video' ? 1 : undefined });
    log('[ai] @' + by.handle + ' made a ' + what + ' for #' + p.hashtag + ' as #' + done.hashtag + (limited ? ', keeping its ' + keep.length + ' limits' : '') + ', asked by member ' + me.id);
    return done;
  }

  // Translation: a member who has connected an AI app has a post put into another language by it, with their own key.
  // Mench pays for no AI: a member with no app connected is not offered it. The translation is published like an answer,
  // by the version that made it, so everyone can read it and nobody pays for the same one twice: it replies to the post,
  // references @Translation, names the member who asked, references its language (English is assumed, as on any post),
  // and ends with the tokens it took and their cost.
  const TRANSLATION = 'translation';
  async function mine(me) {
    if (!me) return [];
    const out = [];
    for (const a of await apps()) if (a.service && await held(q, me, a.id)) out.push(a);
    return out;
  }
  async function translationsOf(postId) {
    const L = await pub.languages(q);
    const rows = await q(`SELECT t.id, t.hashtag, t.creator, cu.handle AS by, cu.name AS byname,
        (SELECT array_agg(l.user_in) FROM mench.links l WHERE l.post_in = t.id AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL) AS refs
      FROM mench.links r JOIN mench.posts t ON t.id = r.post_in JOIN mench.users cu ON cu.id = t.creator
      WHERE r.post_out = $1 AND r.type = $2 AND r.user_in IS NULL AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = t.id AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL)
      ORDER BY t.id`, [postId, REPLY, (await idsOf(q, [TRANSLATION]))[TRANSLATION] || 0]);
    return rows.map(r => { const lang = (r.refs || []).map(N).map(id => L.byId.get(id)).find(Boolean); return { hashtag: r.hashtag, by: { handle: r.by, name: r.byname || r.by }, lang: lang ? { handle: lang.handle, name: lang.name, code: lang.code } : { handle: 'English', name: 'English', code: 'en' } }; });
  }
  async function translate(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const L = await pub.languages(q), want = String(body.to || '').replace(/^@/, '').toLowerCase();
    const to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) throw new Say(Sx('SayChooseALanguageToTranslateInto', "Choose a language to translate into"));
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, ''), LIMITS]);
    if (!p || (!p.open && N(p.creator) !== me.id)) throw new Say(Sx('SayThatNoteDoesNotExist', "That note does not exist"));
    if (!p.open) throw new Say(Sx('SayALimitedNoteIsNotTranslatedItsTranslationWou0bo3', "A limited note is not translated: its translation would be open to everyone"));
    const had = (await translationsOf(p.id)).find(t => t.lang.handle.toLowerCase() === to.handle.toLowerCase());
    if (had) return { ok: true, hashtag: had.hashtag, existing: true };
    const own = (await q(`SELECT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL`, [p.id])).map(r => N(r.user_in)).filter(id => L.ids.has(id));
    if ((own.length ? own.includes(to.id) : to.code === 'en')) throw new Say(Sx('SayIsAlreadyIn7zx0', "#{} is already in {}", p.hashtag, to.name));
    const connected = await mine(me);
    if (!connected.length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstTranslati3wqm', "Connect an AI model with your own key first: translations are made with it"));
    const app = connected.find(a => a.handle.toLowerCase() === String(body.app || '').replace(/^@/, '').toLowerCase()) || connected[0];
    const h = await held(q, me, app.id);
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    if (!asked(me.id, 60)) throw new Say(Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl59xk', "That is a lot of questions in one hour. Try again a little later"));
    { const set = await harnessOf(me), b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') throw new Say(await spentSays(b)); }      // a budget that is spent stops a translation too
    const model = await latest(me, app, h), m = await marks();
    const names = await pub.lookup(q, [p.body], []), langLines = new Set([...L.byId.values()].map(x => '@' + x.handle.toLowerCase()));
    const source = pub.named(String(p.body || ''), names).split('\n').filter(line => !langLines.has(line.trim().toLowerCase())).join('\n').trim().slice(0, 12000);
    // Guardrails (guard.js): the post's words are sent to a model, so the member's rules hold here too. A stand-in is put back in the translation.
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(source, g.set.never) : '';
    if (barred) throw new Say(harness.neverSays(app.service.who, barred, g.field('never')));
    const asks = skill.both('TranslateANoteFaithfully', { ai: app.name, model, language: to.name, member: me.handle, note: p.hashtag, words: g.mask.out(source) });
    let got = null; try { got = await app.service.ask(h.key, model, asks.system, [{ text: asks.text }]); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    if (got.error) throw new Say(got.error);
    const plan = g.mask.on ? g.mask.backIn(planOf(got.text)) : planOf(got.text);
    if (!plan.title) throw new Say(Sx('SaySentBackAnEmptyTranslation7ku1', "{} sent back an empty translation", app.service.who));
    let text = '';
    try { const j = JSON.parse(String(got.text).slice(String(got.text).indexOf('{'), String(got.text).lastIndexOf('}') + 1)); text = String(j.text || '').replace(/\r/g, '').trim().slice(0, 15000); } catch (e) { text = plan.summary; }
    // what it may point to: what the post itself points to (its references are its own, carried into the translation)
    const f = await fields(), quiet = [f.input, f.output, f.cached, f.wrote, f.inPrice, f.outPrice, f.cachedPrice, f.writePrice, f.image, f.video, f.imgPrice, f.vidPrice, ...f.costs].filter(Boolean).map(x => N(x.id));
    const theirs = (await q(`SELECT post_out FROM mench.links WHERE post_in = $1 AND post_out IS NOT NULL`, [p.id])).map(r => N(r.post_out));
    const marksOf = new Set(await q(`SELECT DISTINCT type FROM mench.links WHERE post_in = $1 AND user_out IS NULL`, [p.id]).then(rs => rs.map(r => m.mark(N(r.type))).filter(Boolean)));
    for (const id of AI_LINKS) if (m.mark(id)) marksOf.add(m.mark(id));
    const ok = { marks: marksOf, settings: new Set([...await settings(), ...quiet, ...L.ids]), posts: new Set(theirs) };
    const head = (await protocol(plan.title, ok, { left: 0 })).replace(/\n/g, ' '), said = await protocol(text, ok, { left: 40 });
    const by = await modelUser(site, app, model, h.key), price = await priceOf(f, by.id);
    const took = got.used ? tally(f, { used: got.used, price }, []) : [];
    const tid = (await idsOf(q, [TRANSLATION]))[TRANSLATION], [t] = tid ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [tid]) : [];
    const stands = await standsNow(p, me, m), limited = stands.keep.length > 0;      // open when it was asked: should it have been limited since, so is its translation
    const full = [head, said, stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', t ? m.mark(AI_LINKS[0]) + t.handle : '', (limited ? m.mark(GRANT) : m.mark(AI_LINKS[0])) + me.handle + ' ' + ASKED, ...stands.keep, ...took].filter(x => x && x.trim()).join('\n');
    const tagBase = pub.intentTag(head + '\n' + said, head).base;
    let done = null;
    for (let turn = 0; !done; turn++) {
      try { done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(q, tagBase), language: to.code }); }      // the language it was asked for, not read from the words
      catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
    }
    paid.delete(me.id);
    log('[ai] @' + by.handle + ' translated #' + p.hashtag + ' into ' + to.name + ' as #' + done.hashtag + ', asked by member ' + me.id);
    return { ok: true, hashtag: done.hashtag, by: by.handle, existing: false };
  }

  // Something an AI app makes about a conversation a connection brought in, at a member's press : asked of the member's own AI
  // app with their own key (Mench pays for no AI, and nothing that runs by itself calls this), within their budget and their
  // guardrails. What it made is kept as a post by the version that made it, limited as the conversation is (`limits`: the lines
  // that limit it, such as ;@ and the connection), so whoever reads the conversation reads it too and nobody pays for the same
  // one twice; it names the member who asked and ends with what it took.
  // `refs`: handles the post references (what it is: @ConversationSummary, @Translation, a language). No @handle or
  // #hashtag the model writes becomes a link. { text, hashtag, by: { handle, name } }
  // (`model`: the version to ask, where the caller has one, else the one the app answers with; `may`: the count this use is
  // taken from, where it is not one of the member's questions of the hour; `title` may be made from what came back)
  // (`more`: further lines of references the caller knows are sound, each a user of the ledger with what the post says of it:
  // what a reading of Genie AI's was asked, the skill it went by, the post it goes on from. Made by the caller, never by the model)
  async function aside(site, me, { title, system, text, refs = [], limits = [], more = [], language = 'en', app: want = '', model: wanted = '', may = null, reshape = null, words = false }) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const connected = await mine(me);
    if (!connected.length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect an AI model with your own key first: it is made with it"));
    const app = connected.find(a => a.handle.toLowerCase() === String(want || '').replace(/^@/, '').toLowerCase()) || connected[0];
    const h = await held(q, me, app.id);
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    if (!(may ? may() : asked(me.id, 60))) throw new Say(manySays());
    { const set = await harnessOf(me), b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') throw new Say(await spentSays(b)); }
    const model = wanted || await latest(me, app, h);
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(text, g.set.never) : '';
    if (barred) throw new Say(harness.neverSays(app.service.who, barred, g.field('never')));
    let got = null; try { got = await app.service.ask(h.key, model, system, [{ text: g.mask.out(String(text).slice(0, 60000)) }], words ? { words } : {}); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    // what came to nothing is paid for as well: written down at the AI itself, since no note holds it
    const nothing = async kind => { if (got.used) { const f = await fields(), by = (await versions(app)).find(v => v.model === model); await failedAt(site, me, 0, app.id, model, kind, { used: got.used, cost: by ? await costNow(f, by.id, got.used).catch(() => null) : null }); } };
    if (got.error) { await nothing(got.trouble || 'error'); throw new Say(got.error); }
    let said = String(got.text || '').replace(/\r/g, '').trim();
    if (g.mask.on) said = g.mask.back(said);
    if (!said) await nothing('empty');
    if (!said) throw new Say(Sx('SaySentBackAnEmptyAnswer6ylp', "{} sent back an empty answer", app.service.who));
    // what is kept may be the answer put in shape (a translation's messages, one after another): `reshape` says it, or that nothing usable came
    if (reshape) { said = String(reshape(said) || '').trim(); if (!said) await nothing('empty'); if (!said) throw new Say(Sx('SaySentBackAnAnswerThatCouldNotBeRead9zxf', "{} sent back an answer that could not be read", app.service.who)); }
    const done = await kept(site, me, { app, h, model, got, title: typeof title === 'function' ? title(said) : title, body: said, refs, limits, more: typeof more === 'function' ? more(said) : more, language });
    return { text: said, hashtag: done.hashtag, id: done.id, by: done.by, cost: done.cost };
  }
  // What one use of an AI made and took, kept as a post by the version that did it: its title, its words, what it is
  // (`refs`), who asked, the lines that limit it, and what it took on lines of their own, so it is counted as any answer
  // is. { hashtag, id, by: { handle, name } }
  async function kept(site, me, { app, h, model, got, title, body, refs = [], limits = [], more = [], language = 'en' }) {
    const m = await marks(), f = await fields(), by = await modelUser(site, app, model, h.key), price = await priceOf(f, by.id);
    const took = got && got.used ? tally(f, { used: got.used, price }, []) : [];
    const none = { marks: new Set(), settings: new Set(), posts: new Set() };
    const head = (await protocol(String(title || '').replace(/\n/g, ' ').slice(0, 140), none, { left: 0 })), words = await protocol(String(body || '').slice(0, 18000), none, { left: 0 });
    const full = [head, words, ...refs.map(r => m.mark(AI_LINKS[0]) + String(r).replace(/^@/, '')), peopleLines(me, h, true, m), ...limits, ...(more || []).map(l => String(l).replace(/[\r\n]+/g, ' ')), ...took].filter(x => x && String(x).trim()).join('\n');
    const tagBase = pub.intentTag(head, head).base;
    let done = null;
    for (let turn = 0; !done; turn++) {
      try { done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: await pub.freeTag(q, tagBase), language }); }
      catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
    }
    paid.delete(me.id);
    log('[ai] @' + by.handle + ' made #' + done.hashtag + ' (' + refs.join(', ') + '), asked by member ' + me.id);
    const c = got && got.used ? costOf(price, got.used) : null, usd = f.usd && c !== null && price && N(price.currency) === N(f.usd.id);
    return { hashtag: done.hashtag, id: N(done.id), by: { handle: by.handle, name: by.name || by.handle }, cost: usd ? c : undefined };      // (cost: in US dollars, where the ledger prices the model in them)
  }

  // One use of an AI feature of a member's (apps/3895805.js) by another app, asked of who does that feature for them with
  // their own key: Genie AI reading a guest's message (apps/7704294.js). null where nobody does it (turned off, or no AI
  // app connected); else what aside() hands back, with the app and the model that did it. What it made references the
  // feature, so it is listed and counted as that feature's. `born`: the handle the feature was born with.
  // (`own`: a question of the member's own, asked at their press. Where they have not chosen who does the feature, the AI
  // app they connected first answers it, as it answers any question of theirs: nothing that runs by itself passes this.)
  async function feature(site, me, born, { own = false, ...opts } = {}) {
    const key = String(born || '').toLowerCase();
    let d = me && me.id ? await featureDoer(me, key) : null;
    if (!d && own && me && me.id && !(await features.isOff(me, key).catch(() => true))) { const app = (await mine(me))[0], h = app ? await held(q, me, app.id) : null; if (h) d = { app, h: { key: h.key, model: await latest(me, app, h), conn: h.conn } }; }
    if (!d) return null;
    const fid = (await idsOf(q, [key]))[key], [fu] = fid ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [fid]) : [];
    if (!fu) return null;
    const made = await aside(site, me, { ...opts, app: d.app.handle, model: d.h.model, refs: [fu.handle, ...(opts.refs || [])] });
    return { ...made, app: { handle: d.app.handle, name: d.app.name }, model: d.h.model };
  }
  // who would do a feature for a member, read from the ledger alone: { name } or null where nobody would
  // (`own`: who would answer a question of the member's own: where they chose nobody, the AI app they connected first, unless they turned the feature off)
  const featureBy = async (me, born, own = false) => {
    if (!me || !me.id) return null;
    const key = String(born || '').toLowerCase(), d = await features.doerOf(me, key).catch(() => null);
    if (d) { const by = d.app || (await apps()).find(a => a.auto); return by ? { name: by.name, handle: by.handle, on: true } : null; }      // (where @Auto is to choose, by its own name)
    if (!own || await features.isOff(me, key).catch(() => true)) return null;
    const app = (await mine(me))[0];
    return app ? { name: app.name, handle: app.handle, on: false } : null;
  };

  // One answer in a conversation a messaging connection carries on (apps/3541686.messaging.js; an AI assistant answers a WhatsApp
  // number). Asked of the AI app its member chose, with that member's own key: Mench pays for none.
  // Nothing is published here: the answer is handed back with the model's own user and the lines that say who asked and
  // what it took, and whoever sends it writes it as a post of the thread it answers. `app` is the app's handle.
  //   { text, by: { id, handle, name }, model, app: { handle, name }, lines } or { error }
  const talked = often();                                    // answers an hour for one member's assistant: a loop, or a flood, does not run a key dry
  async function converse(site, me, { app: name, system, text }) {
    if (!me || !me.id) return { error: Sx('SayNoMemberToAskFor', "No member to ask for") };
    const want = String(name || '').replace(/^@/, '').toLowerCase(), connected = await mine(me), app = connected.find(a => a.handle.toLowerCase() === want) || (want ? null : connected[0]);
    if (!app) return { error: Sx('SayTheAIModelTheAssistantAnswersWithIsNotConnec3yh0', "The AI model the assistant answers with is not connected with its member's own key any more"), gone: true };
    const h = await held(q, me, app.id);
    if (!h) return { error: Sx('SayTheAIModelTheAssistantAnswersWithIsNotConnec3yh0', "The AI model the assistant answers with is not connected with its member's own key any more"), gone: true };
    if (!talked(me.id, 400)) return { error: Sx('SayTheAssistantHasAnswered400TimesInTheLastHour62d0', "The assistant has answered 400 times in the last hour: it rests until the hour is over"), rest: true };
    { const set = await harnessOf(me), b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') return { error: await spentSays(b), rest: true }; }      // a budget that is spent rests the assistant too
    const model = await latest(me, app, h);
    // Guardrails (guard.js): the conversation is sent to a model, and its answer goes out to someone. A message that holds
    // a word its member never sends is not sent to the AI; what they mask is masked both ways; and an answer that holds
    // a word they never want in one is not sent on, though what it took is counted (`held`: the lines say so).
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(String(text || ''), g.set.never) : '';
    if (barred) return { error: harness.neverSays(app.service.who, barred, g.field('never')), guard: true };
    let got = null; try { got = await app.service.ask(h.key, model, g.mask.out(String(system || '')), [{ text: g.mask.out(String(text || '')) }]); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    if (!got || got.error || !String(got.text || '').trim()) return { error: (got && got.error) || Sx('SaySentBackNothing9ia0', "{} sent back nothing", app.service.who) };
    got.text = g.mask.back(String(got.text));
    const kept = g.set.neverAnswer.length ? guardRules.holds(got.text, g.set.neverAnswer) : '';      // (not `held`: that is the function that reads the member's key, asked above)
    const by = await modelUser(site, app, model, h.key), f = await fields(), price = await priceOf(f, by.id);
    const [asker] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [me.id]);
    const what = guard.masked(g.set, g.mask.counts());
    const lines = [...(asker ? ['@' + asker.handle + ' ' + ASKED] : []), ...(got.used ? tally(f, { used: got.used, price }, []) : []),
      ...(what && g.set.users.mask ? ['@' + g.set.users.mask.handle + ' ' + harness.maskSays(app.service.who, what)] : []), ...(kept && g.set.users.neverAnswer ? ['@' + g.set.users.neverAnswer.handle + ' ' + harness.heldLine(kept)] : [])];
    log('[ai] @' + by.handle + ' answered in a conversation of member ' + me.id + "'s assistant" + (got.used ? ': ' + got.used.input + ' tokens in, ' + got.used.output + ' out' : '') + (kept ? '; held back by a rule of theirs' : ''));
    if (kept) return { error: harness.heldTalk(kept, g.field('neverAnswer')), guard: true, held: true, by: { id: by.id, handle: by.handle, name: model }, model, app: { handle: app.handle, name: app.name }, lines };
    return { text: String(got.text).trim(), by: { id: by.id, handle: by.handle, name: model }, model, app: { handle: app.handle, name: app.name }, lines };
  }

  /* ---------- a post read before it is published ----------
     "Any post on Mench would first be deciphered using one of the AI agents that's connected... at the same stage that
     we're checking for the hashtag... Not only we check for the hashtag, but we also decipher all the other users and
     posts that might be referenced in the text... decipher the photo and understand the 8 models, create them if
     necessary, or suggest that. And then by the time I send it to all the AIs, already the sequence of those 8 users
     could be referenced directly."
     So when a new post is named (the first press of Publish), one AI app its writer connected reads the draft and what
     it shows, on the writer's own key, and names the particular things in it: products, companies, people, places.
     Each is looked up on the ledger: a thing under @RankedThings of the same name, a user of that handle or name, a
     post of that hashtag. The writer is shown what was found and what is not on Mench yet, and chooses; what they
     choose is referenced in the post as it is published, and a thing not there yet is made a user first (thingsMade,
     as a ranking makes its things: so the ranking that follows finds the very same users, and every model is handed
     the same handles from the start).
     Who reads: whoever does the writer's AI feature for it (apps/3895805.js), with nobody chosen the lowest cost of their
     models that is good enough. Never read: a limited post, a draft that holds a word its writer never sends, a
     draft once their budget is spent, and more than 60 drafts an hour. Nothing is written by the reading itself. */
  const draftsRead = often(), lastRead = new Map();      // drafts read in the last hour, by member; and what the last one of each member found (ten minutes), so what they choose is made by the model that read it
  async function readDraft(site, me, { text }) {
    const none = why => ({ ok: true, none: why, things: [], posts: [] });
    if (!me || !me.id || me.viaKey || me.viaLoop) return none('member');
    const words = pub.clean(String(text || '')).slice(0, 20000);
    if (words.trim().length < 12) return none('short');
    const connected = await mine(me);
    if (!connected.length) return none('app');
    if (!(await features.doerOf(me, featuresOf.BORN.refs).catch(() => null))) return none('off');      // the member's AI feature @PostReferenceSuggestion (apps/3895805.js): no draft is read until they turn it on
    const parsed = await pub.parse(q, words);
    if (pub.isLimited(parsed)) return none('limited');
    const g = await guardOf(me);
    if (g.set.never.length && guardRules.holds(words, g.set.never)) return none('guard');
    const set = await harnessOf(me), f = await fields();
    { const b = await budgetOf(me, f, set); if (b.state === 'spent' && set.over === 'stop') return none('budget'); }
    if (!draftsRead(me.id, 60)) return none('rest');
    // what the draft references already: the files it shows, and the users it names
    const handles = [...new Set([...words.matchAll(/(?:^|[^A-Za-z0-9_])@([A-Za-z0-9]{1,80})/g)].map(m => m[1].toLowerCase()))];
    const refs = handles.length ? await q(`SELECT id, handle, name FROM mench.users WHERE lower(handle) = ANY($1)`, [handles]) : [];
    const fileMap = await filesAmong(refs.map(u => N(u.id))), files = refs.filter(u => fileMap.has(N(u.id))).map(u => fileMap.get(N(u.id))).slice(0, 6);
    const d = await featureDoer(me, featuresOf.BORN.refs, { chars: words.length, files: files.length, videos: files.filter(x => x.kind === 'video').length }); if (!d) return none('app');
    const { app, h } = d, model = h.model;
    const shown = await seeable(app.service, h.key, files, 6);
    const asks = skill.both('FindWhatADraftNames', { ...sized(), words: g.mask.out(pub.named(words, await pub.lookup(q, [words], []))), files: shown.said.join('\n') });
    let got = null; try { got = await app.service.ask(h.key, model, asks.system, [{ text: asks.text }, ...shown.parts]); } catch (e) { got = null; }
    if (!got || got.error || !String(got.text || '').trim()) { log('[ai] a draft of member ' + me.id + ' was not read by @' + app.handle + ' (' + model + '): ' + String((got && got.error) || 'no answer').slice(0, 160)); return none('answer'); }
    const raw = g.mask.back(String(got.text)), things = ranking.thingsOf(raw);
    const by = await modelUser(site, app, model, h.key);
    // each thing, looked up: a thing of that name under @RankedThings; else a user of that handle or name; and a post of that hashtag
    const keys = things.map(t => ranking.key(t.name)), list = (await idsOf(q, [harness.BORN.things]))[harness.BORN.things];
    const known = new Map((list && keys.length ? await q(`SELECT u.id, u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_out
      WHERE l.user_in = $1 AND l.type = ANY($2) AND l.post_in IS NULL AND l.post_out IS NULL AND regexp_replace(lower(u.name), '[^a-z0-9]+', '', 'g') = ANY($3) ORDER BY u.id`, [list, PLACED, keys]) : []).map(u => [ranking.key(u.name), u]));
    const quiet = await settings(), noRef = new Set([me.id, ...(await apps()).map(a => a.id), ...refs.map(u => N(u.id))]);
    const others = new Map();
    for (const u of keys.length ? await q(`SELECT id, handle, name FROM mench.users WHERE lower(handle) = ANY($1) OR regexp_replace(lower(name), '[^a-z0-9]+', '', 'g') = ANY($1) ORDER BY id LIMIT 400`, [keys]) : []) {
      if (quiet.has(N(u.id)) || noRef.has(N(u.id))) continue;
      for (const k of [ranking.key(u.handle), ranking.key(u.name)]) if (k && !others.has(k)) others.set(k, u);
    }
    const posts = keys.length ? await q(`SELECT p.hashtag, ${pub.TITLE ? pub.TITLE('p.body') : "split_part(p.body, E'\\n', 1)"} AS title FROM mench.posts p WHERE lower(p.hashtag) = ANY($1) AND ${OPEN.replace('$L', '$2')} LIMIT 12`, [keys, LIMITS]).catch(() => []) : [];
    const out = things.filter(t => !refs.some(u => ranking.key(u.handle) === ranking.key(t.name) || ranking.key(u.name) === ranking.key(t.name))).map(t => {
      const k = ranking.key(t.name), thing = known.get(k), user = thing || others.get(k);
      return { name: t.name, about: t.about, facts: t.facts, handle: user ? user.handle : ranking.handleFor(t.name), found: user ? { handle: user.handle, name: user.name || user.handle, thing: !!thing } : null };
    });
    if (lastRead.size > 3000) lastRead.clear();
    lastRead.set(me.id, { at: Date.now(), by, site: site.id, things: out });
    // what the reading took is kept as a post by the version that read, which only its member opens: counted in their
    // budgets as any answer is
    try {
      const fid = (await idsOf(q, [featuresOf.BORN.refs]))[featuresOf.BORN.refs], [fu] = fid ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [fid]) : [], alone = await forAlone(me);
      if (fu && alone) await kept(site, me, { app, h, model, got, title: out.length ? Sx('SayNamedInADraft5oyv', "Named in a draft: {}", out.slice(0, 4).map(t => t.name).join(', ')) : Sx('SayNothingToReferenceWasNamedInADraft', "Nothing to reference was named in a draft"),
        body: out.map(t => t.name + (t.found ? ' (' + t.found.handle + ')' : '')).join('\n'), refs: [fu.handle], limits: [alone] });
    } catch (e) { log('[ai] what reading a draft of member ' + me.id + ' took was not kept: ' + String(e && e.message || e).slice(0, 160)); }
    log('[ai] @' + by.handle + ' read a draft of member ' + me.id + ': ' + out.length + ' things named, ' + out.filter(t => t.found).length + ' on the ledger' + (files.length ? ', ' + files.length + ' files shown' : '') + (got.used ? '; ' + got.used.input + ' tokens in, ' + got.used.output + ' out' : ''));
    // `rank`: @AIRanking, by its name today. Where the draft references it every thing it names is one to rank, and each is
    // ticked: the reference says so, as it does once the post is published, and the model that reads is not asked what the post
    // is for
    const rankApp = (await apps()).find(a => a.rank);
    return { ok: true, by: { handle: by.handle, name: await titleOf(app, model), app: app.handle }, rank: rankApp ? rankApp.handle : '', things: out, posts: posts.map(x => ({ hashtag: x.hashtag, title: String(x.title || '').slice(0, 120) })),
      used: got.used ? { input: got.used.input, output: got.used.output } : null };
  }
  /* A hashtag suggested for a post before it is published (apps/3895805.js). Asked as the writer leaves the words
     (page/composer.js), where the member's AI feature @PostHashtagSuggestion is on: of whoever they chose for it, or the
     lowest cost of their models, with their own key. Its words alone are sent, masked as their guardrails say. Never for a
     limited post (it is named at random), a draft that holds a word its writer never sends, once their budget is spent, and
     more than 60 an hour.
     What was suggested is kept as a post by the version that suggested it, which only its member opens, with what it
     took: it counts in their budgets as any answer does. The hashtag handed back is free to take.
     { ok, hashtag, intent, by: { handle, name }, kept } or { ok: true, none: why } */
  const draftsNamed = often();
  async function tagDraft(site, me, { text }) {
    const none = why => ({ ok: true, none: why });
    if (!me || !me.id || me.viaKey || me.viaLoop) return none('member');
    const words = pub.clean(String(text || '')).slice(0, 20000);
    if (words.trim().length < 12) return none('short');
    if (pub.isLimited(await pub.parse(q, words))) return none('limited');
    const d = await featureDoer(me, featuresOf.BORN.hashtag);
    if (!d) return none('off');
    const fid = (await idsOf(q, [featuresOf.BORN.hashtag]))[featuresOf.BORN.hashtag], [fu] = fid ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [fid]) : [];
    const alone = await forAlone(me);
    if (!fu || !alone) return none('off');
    let found = null, made = null;
    try {
      made = await aside(site, me, { app: d.app.handle, model: d.h.model, may: () => draftsNamed(me.id, 60), ...featuresOf.askTag(pub.named(words, await pub.lookup(q, [words], [])).slice(0, 12000)), refs: [fu.handle], limits: [alone],
        reshape: raw => { found = featuresOf.suggestionOf(raw); return found ? found.intent || found.hashtag : ''; },
        title: () => Sx('SayHashtagSuggestedForADraft9434', "Hashtag suggested for a draft: {}", found.hashtag) });
    } catch (e) {
      if (!(e instanceof Say)) throw e;
      log('[ai] no hashtag was suggested for a draft of member ' + me.id + ' by @' + d.app.handle + ' (' + d.h.model + '): ' + String(e.message).slice(0, 160));
      return none('answer');
    }
    return { ok: true, hashtag: await pub.freeTag(q, found.hashtag), intent: found.intent, by: { handle: made.by.handle, name: await titleOf(d.app, d.h.model).catch(() => made.by.name) }, kept: made.hashtag };
  }
  // What the writer chose of the last reading: each is a user to reference. One on the ledger already is handed back as
  // it is; one that is not is made, by the model that read the draft, under @RankedThings, found again by its name where
  // somebody made it meanwhile. Only what that reading named can be asked for. { handles, made }
  async function draftThings(site, me, { names }) {
    const last = me && lastRead.get(me.id);
    if (!last || Date.now() - last.at > 1800000) throw new Say(Sx('SayThatReadingIsNoLongerHerePressPublishAgainTo34oj', "That reading is no longer here. Press Publish again to read the note afresh"));
    const want = new Set((Array.isArray(names) ? names : []).slice(0, 40).map(n => ranking.key(n))), chosen = last.things.filter(t => want.has(ranking.key(t.name)));
    if (!chosen.length) return { ok: true, handles: [], made: 0 };
    const fresh = chosen.filter(t => !t.found);
    const done = fresh.length ? await thingsMade(site, me, last.by, null, fresh.map(t => ({ name: t.name, about: t.about, facts: t.facts, handle: '' }))) : { things: [], made: 0 };
    if (!done) throw new Say(Sx('SayThingsCannotBePutOnThisLedgerYet', "Things cannot be put on this ledger yet"));
    const made = new Map(done.things.map(t => [ranking.key(t.name), t.handle]));
    const handles = chosen.map(t => t.found ? t.found.handle : made.get(ranking.key(t.name))).filter(Boolean);
    if (done.made) log('[ai] @' + last.by.handle + ' put ' + done.made + ' things a draft of member ' + me.id + ' names on the ledger: ' + done.things.filter(t => t.made).map(t => '@' + t.handle).join(', '));
    return { ok: true, handles: [...new Set(handles)], made: done.made };
  }

  /* ---------- the connections line (acts.js, lineFor) ----------
     "Every time I send an AI a message, how can I make sure that, in maybe a one-liner overview, they know all the
     connections that I have and what they can do with it (given the permission settings that they have)? ... The context
     provider has to make sure those are included." He then chose, in a form: the line on every answer to a post he writes
     signed in; that an answer may act through a connection the post does not name; that it says what is missing; the
     same line for apps outside Mench; a team's connections and AI keys marked as the team's; a switch in AI Settings.
       when        a post its member wrote signed in on the site: never a loop's run, a key's or an agent's post (they act
                   through no connection either). Not where they chose Nothing for @AIActions, nor with the line switched
                   off (@AIConnectionsLine), nor off the record (brief.js)
       teams       the teams the post names, of those its writer belongs to: their connections stand first, marked, and
                   the AI keys shared with them are said
       alone       the post is its writer's alone to read: only then may a connection it does not name be opened
       outside     for an app outside Mench (Context Server), which decides by its own switch: said as what is connected
     { text, n, chars, list } or null. No model is asked, and nothing of a credential is read. */
  const linesKept = new Map();                               // member, teams, who reads, what their settings say → the line, kept twenty seconds: a post asked of forty versions reads it once
  async function connectionsLine({ me, teams = [], alone = false, outside = false, among = null }) {      // among: the connections an agent may use, where its maker chose them
    if (!acts || typeof acts.lineFor !== 'function' || !me || !me.id) return null;
    if (!outside && (me.viaKey || me.viaLoop)) return null;
    const set = await harnessOf(me);
    if (!outside && (!set.line || set.actions === 'off')) return null;
    const key = [me.id, teams.map(t => N(t.id)).sort().join('.'), alone ? 1 : 0, outside ? 1 : 0, set.actions, among ? [...among].sort().join('.') || '-' : ''].join(':'), had = linesKept.get(key);
    if (had && Date.now() - had.at < 20000) return had.line;
    const keep = line => { if (linesKept.size > 2000) linesKept.clear(); linesKept.set(key, { at: Date.now(), line }); return line; };
    // the AI keys shared with a team the post names: an answer for the team may be paid by one of them
    const keys = [];
    if (teams.length) try { for (const [, c] of await sharedFor(me, teams.map(t => ({ id: N(t.id), handle: t.handle, name: t.name || t.handle })))) { const app = (await apps()).find(a => a.id === N(c.app !== undefined ? c.app : 0)) || null; keys.push((app ? app.name : c.name) + ' (shared by @' + c.shared.owner.handle + ' with the team @' + c.shared.workspace.handle + ')'); } } catch (e) { /* said without them */ }
    const line = await acts.lineFor(me, { teams, readOnly: set.actions === 'read', reads: !!alone, outside, keys, among });
    if (!line) return keep(null);
    return keep({ text: line.text, n: line.n, chars: line.chars, list: line.list.map(c => ({ handle: c.handle, name: c.name, service: c.service, team: c.team || undefined, own: c.own, reads: c.reads.length, proposes: c.proposes.length })), keys: keys.length });
  }

  /* ---------- Send Preview (sendpreview.js) ----------
     Picked from the context control list: "Before publishing a post that asks an AI: see what each model will be told,
     the tokens and the estimated cost, with a switch per item for that post". What follows reads the ledger as
     publishing the draft would have it answered, and stops there: no model is asked, no token is spent, and nothing is
     written, not even what the page shows of an app (`last`). A draft has no links yet, so what it references is read
     from its words (pub.parse), as publishing reads them.
       who answers    as wakeApps chooses for a post a person writes signed in on the site: the AI apps and versions it
                      references, every app where it asks for all of them, the member's Default AI, the model @Auto
                      chooses, an agent of theirs, and the AI whose post it replies to; then what the member's own rules
                      hold back (their budgets, the most models for one post, a limit on an app or a model, the most one
                      answer may cost, a word they never send). A team, a workflow and a ranking choose as they run: the
                      post is said to set them off, and nothing is costed for it
       what is sent   the parts answerNow puts a question together from, each with its size
       left out       `without`: posts of context its writer switched off for this one post. They are written as the
                      post is published (leaveOut), as links of the hidden type @AIContextLeftOut */
  async function previewDraft(site, me, body) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const words = pub.clean(String((body && body.text) || '')).slice(0, 20000), without = previewRules.withoutOf(body && body.without);
    const blank = { ok: true, asks: [], held: [], more: [], runs: [], parts: [], context: [], left: [], stop: '' };
    if (!words.trim()) return { ...blank, none: true };
    const theirs = body && body.public === true ? [] : await readers.due(words, me);      // a reply that does not say who reads it is read by whoever reads the note it answers
    const parsed = await pub.parse(q, theirs.length ? words + '\n' + theirs.map(x => x.line).join('\n') : words), t = await pub.types(q), all = await apps(), flag = a => ({ handle: a.handle, name: a.name, cover: a.cover || '' });
    const d = previewRules.refsOf(parsed, { mention: t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), replies: [31834, 42337, 1734047], next: NEXT, limits: LIMITS, work: givenTo.TYPES() });
    // the users it asks: those it names, and the writers of the posts it replies to (unless its writer chose that a reply asks only what it references)
    const refs = [...d.mentions], replied = [];
    for (const r of d.replies.length ? await q(`SELECT DISTINCT creator FROM mench.posts WHERE id = ANY($1::bigint[])`, [d.replies]) : []) if (!refs.includes(N(r.creator))) { refs.push(N(r.creator)); replied.push(N(r.creator)); }
    const inDraft = ((parsed && parsed.refs) || []).filter(r => r && r.sign === '@' && !r.creates && r.node).map(r => ({ user_in: N(r.node.id), value: r.value || '' })), set = await harnessOf(me, { rows: inDraft }), f = await fields();      // the sources it references, in its order: what it says of a setting itself holds over its writer's own
    if (refs.some(id => all.some(a => a.command && a.id === id)) && await tellsAI(refs)) for (const a of all) if (a.command) { const i = refs.indexOf(a.id); if (i >= 0) refs.splice(i, 1); }      // itself what an AI is told: it asks nobody by a command
    let followUps = true;
    if (replied.length && !set.followUps) { followUps = false; for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; }
    // what the AI commands it references ask of the model that answers (askedBy, read from the words)
    const asks = commands.read(all.filter(a => a.command && refs.includes(a.id)), inDraft);
    const offRecord = !!asks.offrecord;
    // what it sets off that chooses as it runs (a team, a workflow, a ranking), and what it asks for besides an answer
    const flowApp = all.find(a => a.flow), runs = all.filter(a => refs.includes(a.id) && (a.team || a.flow || a.rank)).map(flag);
    if (flowApp && d.replies.length && !runs.some(x => x.handle === flowApp.handle)) {      // a reply to a workflow of its writer's sets off a run
      const [w] = await q(`SELECT 1 AS n FROM mench.posts o JOIN mench.links k ON k.post_in = o.id AND k.user_in = $3 AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '' WHERE o.id = ANY($1::bigint[]) AND o.creator = $2 LIMIT 1`, [d.replies, me.id, flowApp.id]);
      if (w) runs.push(flag(flowApp)); }
    const more = all.filter(a => refs.includes(a.id) && (a.batch || a.sandbox || a.makes || a.asks === 'review' || a.asks === 'consensus')).map(flag);
    // which models, as wakeApps reads them
    const named = refs.length ? await q(`SELECT u.id, coalesce(nullif(lu.value, ''), u.name) AS name, lv.user_in AS app FROM mench.links lu JOIN mench.users u ON u.id = lu.user_out JOIN mench.users v ON v.id = lu.user_in
      JOIN mench.links lv ON lv.user_out = v.id AND lv.type = $3 AND lv.post_in IS NULL AND lv.post_out IS NULL
      WHERE lu.type = $3 AND lu.user_out = ANY($1) AND lv.user_in = ANY($2) AND ${BORN('v')} LIKE '%versions' AND lu.post_in IS NULL AND lu.post_out IS NULL`, [refs, all.map(a => a.id), INCLUDE]) : [];
    const want = new Map(), how = new Map(), LATEST = '\u0000latest', EACH = '\u0000each', unasked = [];
    const add = (appId, model, why) => { if (!want.has(appId)) want.set(appId, new Set()); want.get(appId).add(model); if (!how.has(appId + ':' + model)) how.set(appId + ':' + model, why); };
    const drop = () => { for (const v of named) if (replied.includes(N(v.id))) { const s0 = want.get(N(v.app)); if (s0) { s0.delete(String(v.name)); if (!s0.size) want.delete(N(v.app)); } } replied.length = 0; };
    const say = (handle, why) => { if (!unasked.some(x => x.handle === handle)) unasked.push({ handle, why }); };
    const each = all.some(a => a.every && refs.includes(a.id)), everyone = refs.includes(ALL);
    for (const a of all) if (a.service) { if (refs.includes(a.id) || everyone) add(a.id, LATEST, refs.includes(a.id) ? (replied.includes(a.id) ? 'reply' : 'named') : 'every'); if (each) add(a.id, EACH, 'every'); }
    for (const v of named) add(N(v.app), String(v.name), replied.includes(N(v.id)) ? 'reply' : 'named');
    { const dfltApp = all.find(a => a.dflt && refs.includes(a.id));
      if (dfltApp) { const dv = await features.defaultOf(me).catch(() => null);
        if (dv) add(dv.app.id, dv.model || LATEST, 'default'); else say(dfltApp.handle, Sx('SayYouHaveNoDefaultAIYetConnectAnAIModelWithYou8mns', "You have no default AI yet: connect an AI model with your own key and it becomes your default")); } }
    if (all.some(a => (a.asks === 'review' || a.asks === 'consensus') && refs.includes(a.id))) { drop(); if (!want.size) { const dv = await features.defaultOf(me).catch(() => null); if (dv) add(dv.app.id, dv.model || LATEST, 'default'); } }
    let agent = null;
    { const made = await agents.usable(me).catch(() => []);
      let ag = made.find(a => refs.includes(a.id)) || null;
      if (!ag && made.length && d.replies.length && followUps) { const [r] = await q(`SELECT m.user_in FROM mench.links m WHERE m.post_in = ANY($1::bigint[]) AND m.user_in = ANY($2::bigint[]) AND m.user_out IS NULL AND m.post_out IS NULL ORDER BY m.id LIMIT 1`, [[...d.replies, ...await wholesOf(d.replies, true)], made.map(a => a.id)]); ag = r ? made.find(a => a.id === N(r.user_in)) || null : null; }
      if (ag) { const dv = await agentDoer(me, ag).catch(() => null);
        if (!refs.includes(ag.id) || replied.length) drop();
        if (dv) { add(dv.app.id, dv.model || LATEST, 'agent'); agent = ag; }
        else say(ag.handle, Sx('SayHasNoModelToAnswerWithConnectAnAIModelWithYo8qdr', "@{} has no model to answer with: connect an AI model with your own key first", ag.handle)); }
      // a command with no AI beside it: the writer's Default AI, as wakeApps has it
      if (!ag && !want.size && commands.alone(all, d.mentions)) { const others = [...d.mentions, ...replied].filter(id => !all.some(a => a.id === id));
        const theirs = (await writersOf(others, all).catch(() => [])).length > 0 || (agentsOut ? (await agentsOut.agentsAmong(me, others).catch(() => [])).length > 0 : false), dv = theirs ? null : await features.defaultOf(me).catch(() => null);
        if (dv) add(dv.app.id, dv.model || LATEST, 'default'); } }
    // a key shared with a team the draft names stands in for its writer's own, for the apps it covers
    const spaces = d.users.length ? await spacesAmong(me, d.users) : []; for (const t of (agent && agent.teams) || []) if (!spaces.some(w => w.id === t.id)) spaces.push(t);
    const shared = await sharedFor(me, spaces), heldX = async appId => shared.get(N(appId)) || held(q, me, appId);
    // the writers of the posts it replies to (replies.js)
    const again = new Map();
    { const wrote = replied.length ? replying.plans(replied, await writersOf(replied, all).catch(() => [])) : [], reached = new Set(), missed = [];
      for (const w of wrote) { const app = all.find(a => a.id === w.app); if (!app || !app.service) continue;
        if (!(await heldX(app.id))) { missed.push({ w, app }); continue; }
        reached.add(w.id);
        if (w.how === 'version') { if (!again.has(app.id)) again.set(app.id, new Set()); again.get(app.id).add(w.model); }
        else if (w.how !== 'make' || !all.some(a => a.makes && refs.includes(a.id))) add(app.id, LATEST, 'reply'); }
      for (const { w, app } of missed) if (!reached.has(w.id)) say(w.handle, Sx('SayConnectWithYourOwnKeyAndItAnswersYourReply9kzz', "connect {} with your own key and it answers your reply", app.name)); }
    let ready = [];
    for (const [appId, models] of want) {
      const app = all.find(a => a.id === appId), h = app && app.service ? await heldX(appId) : null;
      if (!h) { if (app && app.service && refs.includes(appId)) say(app.handle, Sx('SayYouHaveNotConnectedWithYourOwnKeySoItIsNotAs6grl', "You have not connected {} with your own key, so it is not asked", app.name)); continue; }
      const can = await offered(me, app, h.key), list = new Map();
      for (const m of models) { const why = how.get(appId + ':' + m) || 'named';
        if (m === LATEST) list.set(await latest(me, app, h), why);
        else if (m === EACH) { const vs = (await versions(app)).map(v => v.model).filter(x => !can || has(can, x)); for (const x of vs.length ? vs : [await latest(me, app, h)]) if (!list.has(x)) list.set(x, why); }
        else if (can && !has(can, m) && again.has(appId) && again.get(appId).has(m)) list.set(await latest(me, app, h), why);
        else if (can && !has(can, m)) say(app.handle, Sx('SayYourKeyCannotUseSoItIsNotAsked1zmq', "Your {} key cannot use {}, so it is not asked", app.service.who, m));
        else list.set(m, why); }
      for (const [model, why] of list) ready.push({ app, h: { key: h.key, model, conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) }, how: why });
    }
    const boxApp = all.find(a => a.sandbox && refs.includes(a.id)), auto = all.find(a => a.auto && refs.includes(a.id)) || (boxApp && !ready.length && !runs.length ? boxApp : undefined);
    const makes = more.length > 0 && all.some(a => a.makes && refs.includes(a.id));
    if (!ready.length && !auto && !runs.length && !makes) return { ...blank, none: true, held: unasked };
    // the words as an answer reads them, and what its writer's rules hold back before anything is asked
    const text = pub.named(words, await pub.lookup(q, [words], [])).trim(), g = await guardOf(me, spaces), never = g.set.never.length ? x => guardRules.holds(x, g.set.never) : null;
    const out = { ...blank, held: unasked, more, runs, off: offRecord };
    { const word = never ? never(text) : '';
      if (word) return { ...out, stop: harness.neverSays(ready[0] ? ready[0].app.service.who : auto ? auto.name : (runs[0] || more[0] || { name: '' }).name, word, g.field('never')) }; }
    if (set.maxModels && ready.length > set.maxModels) {
      const scores = new Map(); try { for (const c of await candidates(me, f, new Set(), shared)) scores.set(c.the.id + ':' + c.h.model, c.score === undefined ? null : c.score); } catch (e) { /* unscored: the order they were asked in */ }
      const cut = harness.most(ready, set.maxModels, r => scores.has(r.app.id + ':' + r.h.model) ? scores.get(r.app.id + ':' + r.h.model) : null), of = ready.length;
      ready = cut.kept;
      const field = (await titles([harness.BORN.maxModels]))[harness.BORN.maxModels] || '', f0 = (await idsOf(q, [harness.BORN.maxModels]))[harness.BORN.maxModels], [u] = f0 ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [f0]) : [];
      say(u ? u.handle : 'AIMaxModels', set.inNote.maxModels ? Sx('SayOfTheModelsThisNoteAsksWouldAnswerTheBestSco4uv7', "{} of the {} models this note asks would answer, the best scored among them: it says so itself ({}).", cut.kept.length, of, field) : Sx('SayOfTheModelsThisNoteAsksWouldAnswerTheBestSco0w4j', "{} of the {} models this note asks would answer, the best scored among them: {} in your profile says so.", cut.kept.length, of, field));
    }
    if (asks.unread.length) return { ...out, stop: commands.unreadSays(asks.unread[0]) };      // a value one of its commands cannot be read by: nobody would be asked
    const b = await budgetOf(me, f, set);
    if (b.state === 'spent' && set.over === 'stop') return { ...out, stop: await spentSays(b) };
    // what the question is put together from
    const { them, tree, over, files } = await broughtBy(me, d), heard = await talkTold(null, over), aboveIds = new Set(over.ids);
    const above = heard.notes.map(n => ({ post: n.hashtag, by: n.by, title: n.words.split('\n')[0].replace(/[@#]/g, '').slice(0, 120), short: n.short || undefined }));
    // Thread Memory: what its member keeps of the conversation the draft replies in, where they turned it on
    let tmSaid = '', tmPins = 0, tmMemory = false;
    if (!offRecord && d.replies.length) try { const tm = await threadOf(me, d.replies[0]), on = !!(await features.doerOf(me, threads.BORN.feature));
      if (tm) { const may = await readers.tells(them, [...tm.pins.map(x => x.id), ...(tm.memory ? tm.memory.from : [])]), memory = on && tm.memory && !heard.whole && tm.memory.from.every(id => may.has(id)) ? tm.memory : null, pins = tm.pins.filter(x => !aboveIds.has(x.id) && may.has(x.id)); tmSaid = threads.toldText({ memory, pins, member: me.handle }); tmPins = pins.length; tmMemory = !!memory; } } catch (e) { tmSaid = ''; }
    const book = agent && !offRecord ? await agents.notebookOf(me, agent).catch(() => null) : null, notebook = book && (await readers.tells(them, book.from)).size === book.from.length ? book : null, role = agent ? agentRules.roleText(agent, notebook) : '';
    const around = await aroundOf(site, me, text, 0).catch(() => ({ users: [], posts: [] }));
    if (around.posts.length) try {      // as answerNow: what is switched off, or left out of this post, is not named among the posts found near it
      const gone = new Set([...await brief.offFor(me), ...without]);
      if (gone.size) { const tags = new Set((await q(`SELECT lower(hashtag) AS h FROM mench.posts WHERE id = ANY($1::bigint[])`, [[...gone]])).map(r => r.h)); around.posts = around.posts.filter(x => !tags.has(String(x.hashtag).toLowerCase())); }
    } catch (e) { /* the list as it was found */ }
    if (never) { around.users = around.users.filter(u => !never(u.handle + ' ' + u.name + ' ' + (u.about || ''))); around.posts = around.posts.filter(x => !never(x.hashtag + ' ' + x.title)); }
    const nearSaid = '\n\nUsers on Mench you may refer to:\n' + (around.users.length ? around.users.map(u => '@' + u.handle + ' (' + u.name + ')' + (u.about ? ': ' + u.about : '')).join('\n') : '(none found)')
      + '\n\nPosts on Mench you may refer to:\n' + (around.posts.length ? around.posts.map(x => '#' + x.hashtag + ': ' + x.title).join('\n') : '(none found)');
    const gather = left => brief.gather({ site, me, p: { id: 0, body: words }, text, skip: never ? x => !!never(x) : null, agent, bare: offRecord, draft: d, without: left, also: [...over.ids, ...tree.ids] });
    const told = await gather(without), base = without.length ? await gather([]) : told;
    const tells = runs.length ? [] : askedSays(asks, (ready[0] || {}).app || { service: {} }, me, { web: !!me.admin });      // what its commands say to the model, by the first that would answer
    const parts = [
      ...(role ? [{ key: 'agent', chars: role.length, name: agent.name }] : []),
      { key: 'post', chars: Math.min(text.length, 8000) },
      ...(tmSaid ? [{ key: 'thread', chars: tmSaid.length, n: tmPins, memory: tmMemory }] : []),
      ...(above.length ? [{ key: 'above', chars: heard.chars, list: above, left: heard.left, closed: heard.notes.filter(n => n.hidden).length }] : []),      // (closed: named and not told, since somebody who will read the answer may not read it)
      ...(tree.posts ? [{ key: 'tree', chars: tree.text.length, n: tree.posts, closed: tree.posts - tree.ids.length }] : []),
      { key: 'near', chars: nearSaid.length, users: around.users.length, posts: around.posts.length },
      ...(told.text ? [{ key: 'context', chars: told.chars }] : []),
      ...(tells.length ? [{ key: 'asks', chars: askedRule(tells, me).length, list: tells.map(x => x.name) }] : [])];
    // how heavy the rules take the post to be, and what an answer is taken to cost: the estimate budgets are checked against (shapeOf), and one over every part listed here
    const s = shapeOf(me, text, { tree: tree.posts ? tree : null, files, thread: over.depth, through: false, extra: Math.min(told.chars, 60000) + heard.chars, asks });
    if (boxApp) s.need.code = true;
    const est = route.estimate(s.w.weight, parts.reduce((a, x) => a + x.chars, 0), files.length), rulesTokens = route.estimate(s.w.weight, 0, 0).input;
    parts.unshift({ key: 'rules', tokens: rulesTokens });
    if (files.length) parts.push({ key: 'shows', n: files.length, tokens: route.estimate(s.w.weight, 0, files.length).input - rulesTokens });
    // the choosing, where it is the rules' to make: the lowest cost model once a budget is spent, or @Auto's
    let note = '';
    if (!runs.length) {
      if (b.state === 'spent') {
        const r0 = route.choose(await candidates(me, f, new Set(), shared), { policy: 'lowest', weight: s.w.weight, need: s.need, est: s.est, cap: set.answer });
        note = await spentSays(b); ready = r0 && r0.pick ? [{ app: r0.pick.the, h: r0.pick.h, how: 'lowest' }] : [];
        if (!ready.length) return { ...out, stop: note };
      } else if (auto) {
        const mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(pub.intentTag(words, parsed.title).base)) : null;
        const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
        if (!r) say(auto.handle, harness.noneSays(auto.handle));
        else if (!r.pick) say(auto.handle, harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || ''));
        else { const same = ready.find(x => x.app.id === r.pick.app && x.h.model === r.pick.h.model); if (same) same.how = 'auto'; else ready.push({ app: r.pick.the, h: r.pick.h, how: 'auto' }); }
      }
    } else ready = [];
    // each model that would be asked: its list price on the ledger, and what its member's limits say of it
    const list = [];
    for (const r of ready.slice(0, 60)) {
      const v = (await versions(r.app)).find(x => x.model === r.h.model), price = v ? await listPrice(f, v.id) : null, title = await titleOf(r.app, r.h.model).catch(() => r.h.model);
      const row = { app: flag(r.app), model: r.h.model, title, how: r.how, agent: r.how === 'agent' && agent ? { handle: agent.handle, name: agent.name } : undefined, shared: r.h.shared ? r.h.shared.workspace.name : undefined,
        tokens: { input: route.reads(price, est), output: est.output }, cost: route.costOf(price, est), stop: r.how === 'agent' && agent ? await agentPast(agent).catch(() => '') : '' };
      if (!row.stop && !r.h.shared && v) { const over = await overLimit(me, f, r.app.id, v.id).catch(() => null);
        if (over) { const B = harness.BORN, born = over.kind === 'app' ? B.appBudget : B.modelBudget; row.stop = harness.limitSays(over.kind === 'app' ? r.app.name : title, over.spent, over.cap, (await titles([born]))[born] || ''); } }
      if (!row.stop) { const cost0 = route.costOf(price, s.est), noted = !!set.inNote.answer, own = r.h.shared ? (await harnessOf(r.h.shared.workspace)).answer : set.answer, cap = r.h.shared && noted ? Math.min(own || Infinity, set.answer) : own;
        if (cap && cost0 && cost0 > cap) row.stop = harness.capSays(title, cost0, cap, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '', noted && cap === set.answer); }
      list.push(row);
    }
    // what it is told of its writer's context, kind by kind; and what they left out for this post, so it can be put back
    const K = told.kinds || {}, toldIds = new Set((told.ids || []).map(N));
    const item = (x, kind, isOut) => { const at = x.root && x.root.id ? x.root : x;
      return { id: N(at.id), post: x.hashtag, title: String(x.title || x.hashtag).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90), kind, from: x.from, mine: brief.SWITCHED.has(at.from), named: kind === 'context' || undefined, chars: N(x.sent || 0), tokens: previewRules.tokensOf(x.sent), out: !!isOut,
        doc: x.root && N(x.root.id) !== N(x.id) ? String(x.root.title || x.root.hashtag).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) : undefined, project: x.project ? x.project.name : undefined }; };
    const context = Object.keys(told.used || {}).map(k => ({ kind: K[k] ? { handle: K[k].handle, name: K[k].name } : { handle: '', name: k }, items: told.used[k].map(x => item(x, k, false)) }));
    const left = [], gone = new Set(without);
    for (const k of Object.keys(base.used || {})) for (const x of base.used[k]) { const at = x.root && x.root.id ? x.root : x; if (gone.has(N(at.id)) && !toldIds.has(N(x.id)) && !left.some(y => y.id === N(at.id))) left.push({ ...item(at, k, true), post: at.hashtag, doc: undefined, kindName: K[k] ? K[k].name : k }); }
    const total = previewRules.sumOf(parts);
    // the connections line, where it is told: how many, how large, and which (theirs to see)
    const lineSaid = told.line ? { n: told.line.n, tokens: previewRules.tokensOf(told.line.chars), list: told.line.list, keys: told.line.keys, opens: !them.open && them.who.length === 1 && them.who[0] === N(me.id) } : null;
    return { ...out, line: lineSaid, asks: list, held: unasked, note, parts, context, left, total: { tokens: est.input, output: est.output, chars: total.chars }, weight: s.w.weight,
      hub: await (async () => { const id = (await idsOf(q, ['contexthub'])).contexthub, [u] = id ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [id]) : []; return u ? { handle: u.handle, name: u.name } : null; })(),
      offName: offRecord ? asks.names.offrecord : (all.find(a => a.asks === 'offrecord') || {}).name || '', offHandle: (all.find(a => a.asks === 'offrecord') || {}).handle || '' };
  }

  /* ---------- @Batch: the batches in flight, and what is done when one comes back ----------
     A batch in flight is a link of the hidden type @BatchRun at its post. The server looks at each once a minute
     (server.js, batchesDue): it asks the maker, with the member's own key, whether the batch has come back, which costs
     no tokens. When it has, the link is voided under the ledger's writer lock, so two servers never answer one batch
     twice, and the answer is written as any answer is, at the batch's price. One that failed, or did not come back
     within 26 hours, is let go and its member told on the app. */
  async function batchRuns() {
    const type = (await idsOf(q, [harness.BORN.batchRun]))[harness.BORN.batchRun]; if (!type) return [];
    return (await q(`SELECT l.id, l.user_in AS member, l.post_out AS post, l.num AS app, l.value, c.domain, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.user_in IS NOT NULL AND l.post_out IS NOT NULL AND l.post_in IS NULL AND l.user_out IS NULL ORDER BY l.id LIMIT 200`, [type]))
      .map(r => { const v = String(r.value || ''), i = v.lastIndexOf(' '), [id, mark = '', shut = ''] = (i > 0 ? v.slice(i + 1) : '').split('~'); return { shut: !!shut, link: N(r.id), member: N(r.member), post: N(r.post), app: N(r.app), model: i > 0 ? v.slice(0, i) : '', id, mark, site: N(r.domain), since: new Date(r.time).getTime() }; })
      .filter(r => r.model && /^[\w-]{3,200}$/.test(r.id));
  }
  // one batch looked at: 'answered', 'dropped', or '' while it is still away
  async function batchLook(site, me, run) {
    const app = (await apps()).find(a => a.id === run.app), k = me.id + ':' + run.app, who = (app && app.service && app.service.who) || (app ? app.name : 'its maker');
    const take = () => write(async wr => { const [still] = await wr(`SELECT id FROM mench.links WHERE id = $1`, [run.link]); if (!still) return false; await add(wr, site, me.id, VOID, { voids: run.link }); return true; });
    const drop = async why => { if (await take()) { last.set(k, { ok: false, at: Date.now(), error: harness.lostSays(who, why) });
      try { const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (type) await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, type, me.id, run.post, run.app, (String(run.model).replace(/\s+/g, '') + ' batch').slice(0, 200)]); } catch (e) { /* the member is told either way */ }
      log('[ai] the batch of member ' + me.id + ' at ' + who + ' was let go (' + why + ')'); } return 'dropped'; };
    const h = app && app.service && app.service.batch ? await held(q, me, app.id) : null;
    if (!h) return drop('gone');
    const got = await app.service.batch.poll(h.key, run.id);
    if (got.pending) return Date.now() - run.since > 26 * 3600000 ? drop('late') : '';
    if (got.error) return drop('failed');
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator, p.version FROM mench.posts p WHERE p.id = $1`, [run.post]);
    if (!p || N(p.creator) !== me.id) return drop('failed');                            // the post is gone: nothing to answer
    p.body = await openBody(p, me);
    const m = await marks(), keep = p.body === null ? null : await keepOf(p.id, m);
    if (keep === null) return drop('failed');
    if (!(await take())) return '';                                                    // another server took it up a moment ago
    const share = (await batchOf()).get(app.id) || 1;
    await answer(site, me, p, app, { key: h.key, model: run.model, conn: h.conn }, { m, keep, via: { batch: share, got: { text: got.text, used: got.used }, since: run.since, mark: run.mark || '', past: run.shut && N(p.version) > run.link, code: await namesBox(p.id).catch(() => false) } });      // a post that asked for the sandbox: its batched answer says it ran no code
    return 'answered';
  }
  // which of these notes are answers an AI wrote for this member (apps/7694814.js, apps/7694844.js)
  async function answeredFor(me, ids) { return new Set(ids.length ? (await q(`SELECT DISTINCT k.post_in FROM mench.links k WHERE k.post_in = ANY($1::bigint[]) AND k.user_in = $2 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = ANY($3)`, [ids, me.id, ASKS])).map(r => N(r.post_in)) : []); }
  /* What an answer was told of the notes around the one it answers, as they stand now: the conversation above that note and the notes it
     leads to, each { id, post, title, chars }. For the member it was written for (apps/7694814.js, sources) */
  async function toldAround(me, id) {
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = $1 AND l.type = ANY($2::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id LIMIT 1`, [N(id), require('./readers').ANSWERS]); if (!p) return { talk: [], leads: [] };
    const them = await readers.everyone({ id: p.id }), [t, tree] = await Promise.all([talkOver(me, p, them), treeOf(me, p, them)]), first = words => String(words || '').split('\n').find(l => l.trim()) || '';
    const rows = tree.ids.length ? await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE id = ANY($1::bigint[]) ORDER BY array_position($1::bigint[], id)`, [tree.ids]) : [], leads = [];
    for (const r of rows) { const words = await readAs(r, me); if (words !== null) leads.push({ id: N(r.id), post: r.hashtag, title: first(words), chars: Math.min(words.length, TREE_EACH) }); }
    return { talk: talks.fit(t.notes).notes.filter(n => !n.hidden).map(n => ({ id: n.id, post: n.hashtag, title: first(n.words), chars: n.words.length + n.ideas.reduce((a, x) => a + x.words.length, 0) })), leads };
  }
  // What an AI is told of a note another one leads to, for everybody of `them` to read (apps/7723776.js, the context of a note): { text, files, ids, posts, levels }
  const treeTold = (me, id, them) => treeOf(me, { id: 0, leads: [N(id)] }, them);
  return { notebooks: agents, treeTold, lately, tagDraft, previewDraft, leaveOut: (site, me, post, list) => previewWrites.leaveOut(site, me, post, list), hub, agents, threadList, threadShown, threadSave, defaultOf: me => features.defaultOf(me), readAs, chainUp,
    // What Mench would tell a model for these words, with no post behind them (apps/7694841.js): gathered as for an answer everyone
    // reads, or (alone) one only its member reads; what their guardrails never tell is left out (`never`), and `mask` is what they mask.
    // `teams`: as for a note that names these teams, with the closed notes of these alone
    contextFor: async (site, me, text, alone, teams = null) => { const g = await guardOf(me, []), never = g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null;
      const told = await brief.gather({ site, me, p: { id: 0, body: String(text || '') }, text: String(text || ''), skip: never, alone: alone === true || !!teams, line: false, ...(teams ? { teams, draft: { users: teams, posts: [], limits: '', work: [] } } : {}) }); return { used: told.used || {}, never, mask: t => g.mask.out(String(t || '')) }; },
    connectionsFor: me => connectionsLine({ me, outside: true }),      // the connections line as an app outside Mench is given it (apps/7694841.js)
    answeredFor,
    resolveModel: async (me, typed) => features.resolve(me, typed ? await features.choiceId(me, typed) : 0), modelChoices: me => features.choices(me),      // who answers for a member: the app or version they name, else their Default AI (apps/7694817.js)
    whoHears, showsOf, standingAt, askOnceMore, hiddenCounts, offRecordAmong, contextKinds, setFeature: (...a) => features.set(...a), writingFeatures: me => features.writing(me), underWay: () => underWay.size, cutShort, cutRuns, askAgain, turnsNow, setLimit, limitsOf, GENERIC, modelsAmong, icons, iconOf, plainId, twinAmong, routeFollows, offeredBy, modelUser, settle, listOf, readDraft, draftThings, AI_APPS, commandsId, askedBy, writersOf, GRANT, apps, versions, mediaOf, spent, budget, rankingOf, rankingFor, batchRuns, batchLook, agentRuns: async () => (agentsOut ? agentsOut.waiting() : []), agentLook: (site, me, run) => agentsOut.lookAt(site, me, run), brief, traces, standing, split, share, shares, flowOf, pickBest, picksAll, harnessOf, guard, mine, translate, translationsOf, aside, feature, featureBy, state, stateOf, connect, models, setModel, disconnect, wake, planOf, converse, discover, newOnes, nameOf, arrange, SERVICES };
};
module.exports.call = call;
module.exports.SERVICES = SERVICES;      // for the tests of how each service is asked (ai.test.js)
module.exports.drawModel = drawModel;
module.exports.why = why;
module.exports.connsOf = connsOf;
module.exports.CUT = CUT; module.exports.cutKind = cutKind; module.exports.cutGroups = cutGroups; module.exports.stillComing = stillComing;      // an answer a restart cut off, and those still on their way (ai.again.test.js)
