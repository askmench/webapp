// AI apps: a member's own connection to an AI, and the answers it gives on the ledger.
//
// The AI apps are the entities the ledger lists under @AIApps. A member follows one like any entity. A member who also gives
// it an API key of their own has a connected follow: the Follow link carries the key as its value, a private value of that
// member's key, so the ledger holds it and nobody reads it. With no value the link is a plain follow again.
//
//   Follow   entity_in = the AI app, entity_out = the member, value = { k: the key, m: the model chosen }, a private value
//
// When a member publishes an intent that references an AI app they are connected to (or one exact model of it, by the entity
// that stands for that model), the server asks that AI with the member's key. The AI is shown the intent as it reads, the
// photos and videos it holds, and the entities and intents on Mench that bear on it, and is told the Mench protocol: what an
// intent is, how an intent refers to entities and intents, and which kinds of link it may write. It answers in that protocol, and
// its answer is published as intents written by the entity that stands for the exact model:
//
//   a lead intent     the answer in a line and a few sentences: a public reply to the intent that asked, which leads on to
//   idea intents      one intent per idea, each about a single thing, referring to the entities and intents it draws on
//
// So every AI's answer to the same intent has the same shape, and the answers can be read, walked and compared side by side.
// The answer keeps the intent's own limits: each of its intents carries the same restrictions as the intent that asked, and
// names the member who asked with an "Admin Entity" link, so they can read what was answered for them. The key is used
// for nothing else, is never sent to a browser, and is never logged.
'use strict';
const often = require('./often');
const together = require('./together');
const { made } = require('./memory');
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on the ledger
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const givenTo = require('./given');                    // whom the work of an intent is given to
// where nobody says who reads what (a test with no ledger): an answer is everybody's, and no intent is told
const OPEN_TO_ALL = { everyone: async () => ({ open: true }), tells: async () => new Set(), limitsOf: async () => new Map(), due: async () => [] };
const spaces = require('./spaces');                      // who opens a space, and which spaces are above one
const { BORN, idsOf } = require('./born');                      // entities this file knows by name are found by the handles they were born with
const stream = require('./stream');                            // an answer read while its maker writes it
const { costOf, amount, tally } = require('./tally');          // what an answer took and what that cost
const webpages = require('./webpages');                        // the pages of the web an answer cites, each an entity it references
const misses = require('./misses');                            // which AI models have stopped answering a member
const { means } = require('./theirwords');              // what a maker's words mean here: out of credit, asked too often, a small version
const retirement = require('./apps/3895802.retired');      // the models their makers shut down, and who answers in their place
const standard = require('./answer');                      // what an answer is made of: the one standard for every model
const arenaRules = require('./apps/7694832');      // Model Arena: what a model is told when an intent asks for a review or a consensus
// What a model is told stands in no file: each instruction is a skill on the ledger, read from memory by the hashtag it was
// born with (skills.js). What is said here is what each has to hold: the values this file fills in, and the names it reads
// the reply by.
const skill = require('./skills').reads({
  AnswerInEntitiesAndIntents: { needs: 'ai, model, member, kinds, entity kinds, mention, reply, opposing, next', may: 'most ideas, most entities, most references, pictures, videos, least seconds, most seconds, usual seconds',
    holds: ['"language"', '"kind"', '"title"', '"summary"', '"entities"', '"name"', '"maker"', '"is"', '"says"', '"ideas"', '"text"', '"about"', '"under"', '"writing"', '"pictures"', '"videos"', '"prompt"', '"caption"', '"idea"', '"seconds"'] },
  ShowANoteWithWhatItReferences: { needs: 'role, review, intent, member, words, thread, tree, together, loop, files, entities, connections', may: 'tree shows, by' },
  ShowAConversationFromItsFirstNote: { lists: { intents: 'intent, by, answers?, you?, short?, gap?, hidden?, words, parts?, about?', 'intents.ideas': 'idea, says' }, may: 'files' },
  GoOnWithAConversation: { may: 'about' }, GoOnFromYourLastWords: { needs: 'words' },
  MakeOnlyWhatAReplyAsksFor: { needs: 'made', may: 'pictures, videos', holds: ['"from"', '"change"', '"extend"'] },
  SayWhatAnAICannotSee: { lines: { photo: '', 'photo by address': '', 'photo not shown': '', 'voice note': '', video: '', 'video too large': '', 'video not read': '', 'video in frames': 'length?, count, times', 'video not shown': '', 'intent met again': 'place', 'intent limited': '', 'intent shows': 'files' } },
  SearchTheWebForWhatIsCurrent: {}, OpenThePagesAnIntentNames: {}, RunCodeToBeExact: {},
  AnswerTheWayANoteAsks: { may: 'member', lists: { asks: 'name, says' } },
  TranslateANoteFaithfully: { needs: 'language, words', may: 'ai, model, member, intent', holds: ['"title"', '"text"'], both: true },
  MakeWhatANoteDescribes: { needs: 'words', may: 'before, video, tree' },
  TryWhetherAModelAnswers: { both: true },
  ListTheThingsToRank: { may: 'others, asked, most things, name length, facts length', holds: ['"things"', '"name"', '"about"', '"facts"', '"title"', '"summary"'] },
  GatherTheFactsToRankBy: { needs: 'things', may: 'others, asked, count, facts length', holds: ['"things"', '"handle"', '"facts"', '"ranked"'], both: true },
  RankTheSameThings: { needs: 'things', may: 'list', holds: ['"ranks"'], both: true },
  SumUpEveryRanking: { may: 'orders, count, list', lists: { things: 'handle, place?, name?, facts?, mean?, ranks', said: 'by, intent?, words' }, both: true },
  DrawATeamsAnswersTogether: { lists: { parts: 'n?, part, title?, by, answer, words' }, may: 'missing, total' },
  DoOneStepOfAWorkflow: { needs: 'words', may: 'workflow, title, member, total, n, step', lists: { done: 'n?, step?, title?, by?, answer, words' } },
  FindWhatADraftNames: { needs: 'words, files', may: 'most things, name length, facts length', holds: ['"things"', '"name"', '"about"', '"facts"'], both: true },
});
const route = require('./apps/5705432'), harness = require('./harness'), outbound = require('./outbound'), guardRules = require('./guard'), ranking = require('./rank'), replying = require('./replies'), commands = require('./commands'), talks = require('./conversation');      // the harness: @Auto's rules, and the entities a member's choices are kept under

const ASKED = 'asked, with their own key';                  // what the line that names the asker says, on every intent of an answer
// Shared keys. When the key of a connection shared with a space paid, the asker's line says so, a second line
// names the member whose key it is, and the cost is theirs: every sum of what a member's answers cost counts the intents
// that name them with either of PAYS. A third kind of line names who an answer is for (a space, a listing, an
// owner): what AI Usage splits costs by.
const ASKED_SHARED = 'asked, with a shared key', PAID = 'paid, with a key they share', BILLED = 'is billed for this answer';
const PAYS = [ASKED, PAID], ASKS = [ASKED, ASKED_SHARED], SAYS = new Set([...ASKS, PAID, BILLED]);      // SAYS: what the lines that name people say on an answer: they are no part of what it says
const MAKES = { allphotoagents: 'image', allvideoagents: 'video' };      // the two agents that make instead of answering, by the handles they were born with
const ID = require('./ids'), { AI_APPS, DATA_SINGLE: SINGLE, TOP_MODELS: ALL, FOLLOW, INCLUDE, ENTITY, VOID, GRANT, REPLY, NEXT, CURRENCIES } = ID;
const EVERY = 'allmodels', MENTION_KIND = 'mentions', N = Number;
// the kinds of link an AI may write in its answer, by their ids on the ledger: Mention, Repost (leads to), Public Reply,
// Community Notes. Restrictions, automations and reports are for members to write, not for an answer.
const AI_LINKS = [ID.MENTION, NEXT, REPLY, ID.WARNING];
const ASKING = [REPLY];                                       // the answers that ask again who wrote the intent: a reply. A community note says what is right, and asks nobody
const PLACED = [INCLUDE, ID.PIN_ENTITY];
const MEDIA = require('./numbers')({ pictures: 'PicturesInAnAnswer', videos: 'VideosInAnAnswer', refs: 'ReferencesInAnAnswer' });
const MB = 1024 * 1024;
const SECONDS = require('./numbers')({ least: 'SecondsOfTheShortestVideo', most: 'SecondsOfTheLongestVideo', usual: 'SecondsOfAUsualVideo' });          // the length of a video an AI asks for, in seconds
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
// it can (ALLOWS.small)
const ALLOWS = require('./numbers')({ lately: 'AnswersACostIsReckonedBy', goesOn: 'TimesACutAnswerGoesOn', enough: 'CharactersOfACutAnswerWorthKeeping', many: 'ModelsAskedWithoutAYes', room: 'TokensAnAnswerMayTake', small: 'TokensOfASmallModel', wait: ['MinutesAnAnswerMayTake', 60000], again: ['MinutesToAskAgainAfterARestart', 60000],
  lost: ['DaysAMissingAnswerIsSaid', 86400000], readers: 'AnswersPreparedAtOnce', writers: 'AnswersWrittenAtOnce', parts: 'PartsAnsweredOneByOne' });
// One long question to a service (stream.js): its answer read as it is written, and what it took known even where it was cut off.
// A service that will not send a stream is asked for its answer whole
const unstreamed = new Set();
async function askLong(url, { headers, body, ms, shape, plain = body, hears }) {
  const at = url.split('?')[0] + ' ' + String(body.model || '');
  if (!unstreamed.has(at)) { const r = await stream.long(url, { headers, body, ms: ms || ALLOWS.wait, shape, hears }); if (r.status !== 400 || !/stream/i.test(errText(r.data))) return r; if (unstreamed.size > 500) unstreamed.clear(); unstreamed.add(at); }
  return call(url.replace(':streamGenerateContent?alt=sse', ':generateContent'), { method: 'POST', ms: ms || ALLOWS.wait, headers, body: plain });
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
// Which models an intent asks of an app: the one it answers with today, every one of its versions, or one by its own id
const LATEST = '\u0000latest', EACH = '\u0000each';
// How far an answer may go on the web: searches and pages read in one request, the words one page may take, and how often a
// long one may be taken up again. Each search costs the member's key (@WebSearchPrice).
const WEB = require('./numbers')({ searches: 'WebSearchesInAnAnswer', reads: 'WebPagesReadInAnAnswer', pageTokens: 'TokensOfAWebPage', turns: 'TimesASearchGoesOn' });
// A ranking (rank.js): what the model that goes first, each model that ranks, and the one that sums up are told beyond the rules of every answer
const sized = () => ({ 'most things': ranking.MOST.things, 'name length': ranking.MOST.name, 'facts length': ranking.MOST.facts });
const RANK_RULE = {
  // (where the writer chose the things before publishing, the intent references them already: they are the set, and the model that goes first only says what the intent tells of each)
  list: r => r.given ? skill.both('GatherTheFactsToRankBy', { ...sized(), asked: r.asked, others: r.asked > 1, count: r.given.length }).system : skill('ListTheThingsToRank', { ...sized(), asked: r.asked, others: r.asked > 1 }),
  rank: () => skill.both('RankTheSameThings', {}).system, sum: () => skill.both('SumUpEveryRanking', {}).system };
// the tokens an answer took, as the service counted them: null when it did not say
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
    : status === 404 ? Sx('SayDoesNotOfferThatModelToThisKey11jh', "{} does not offer that {model} to this key", who)
    : status === 413 ? Sx('SayFoundTheIntentAndItsFilesTooLargeToReadAtOnc25wz', "{} found the {intent} and its files too large to read at once", who)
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
// Whether a reply was cut short: 'line', the connection broke while it was written; 'late', it was waited for as long as its member waits; 'room', it had used up what it may write (each maker's own word for that)
const shortOf = (r, why) => r && r.cut ? r.late ? 'late' : 'line' : /^(length|max_tokens|MAX_TOKENS|max_output_tokens|model_context_window_exceeded)$/.test(String(why || '')) ? 'room' : '';
/* A question asked to the end. Where the reply was cut short, the same model is shown its own words so far and goes on from the last of them, some times at the most
   (@TimesACutAnswerGoesOn), with no tool of its own; all of it is paid for, and counted. What is not whole then is handed on as far as it goes (answer.js reads it so),
   unless hardly anything had come. `on`: how often it went on; `short`: why it is not whole even so. */
async function askWhole(service, key, model, system, parts, opts = {}) {
  const seen = r => r && r.text && !r.short && !opts.words && standard.unfinished(r.text) ? { ...r, short: 'room' } : r;
  let got = seen(await service.ask(key, model, system, parts, opts));
  for (let on = 0; got && !got.error && got.short && got.short !== 'late' && on < ALLOWS.goesOn; on++) {
    const had = got.text, next = await service.ask(key, model, system, [...parts, { text: skill('GoOnFromYourLastWords', { words: webpages.placed(had) }) }], { ...opts, web: '', opens: '', code: false, cache: false, words: true, ...(opts.hears ? { hears: t => opts.hears(standard.joined(had, t)) } : {}) });
    got = { ...got, used: next && next.used ? plusUsed(got.used, next.used) : got.used, ...(next && next.text ? { text: standard.joined(had, next.text), short: next.short || '', on: on + 1 } : {}) };
    if (!next || !next.text) break;
    got = seen(got);
  }
  return got && (got.short === 'line' || got.short === 'late') && String(got.text || '').length < ALLOWS.enough ? { ...fault(0, service.who, null), used: got.used } : got;
}
const clip = s => Math.min(SECONDS.most, Math.max(SECONDS.least, Math.round(N(s) || SECONDS.usual)));

// A model that speaks or listens rather than writes (a voice or live model, speech to text) answers no intent: GPT-Live 1.1 is
// OpenAI's voice model, offered by the same list as its writing models, and asked to write it only refuses
const SPOKEN = /(^|[-_.])(live|voice|speech|realtime|audio|tts|transcribe|transcription)([-_.]|$)/i;
const geminiWrites = id => /^gemini/.test(id) && !/(embedding|tts|image|banana|live|audio|transcribe|robotics|computer-use|aqa)/.test(id);
// Google's picture models were first named after the Gemini they are made from ("gemini-3.1-flash-image" is Nano Banana 2) and
// carry their own number since ("gemini-nano-banana-3"). A picture model is told by either name, and the ledger says which older
// one goes by which newer (@OtherModelIDs), so a new one is known as newer than the one listed and takes its place.
const geminiDraws = id => /(image|banana)/.test(id) && !/(embedding|tts|live|audio)/.test(id);
/* Looking things up. A maker's own search, run by it while its model answers, on the member's key: what a model is told of it goes with it
   (`opts.web`), so that one that is asked without it is not told that it can. Every answer says which pages it cites (webpages.js): `pages`,
   marked in its words, and `opened`, those it was shown (`read`: those it opened).
   OpenAI, xAI and Meta give it to a model asked through their Responses, and nothing of the question is kept there (`store`). Null where the
   service or the model gives none: it is asked without, and one that refused twice in a row is asked so at once for some hours (`unlooked`) */
const unlooked = new Map(), looksAt = at => { const no = unlooked.get(at); return !no || no.times < 2 || Date.now() - no.at > 6 * 3600000; };
const looked = (at, did) => { if (did) return unlooked.delete(at); if (unlooked.size > 500) unlooked.clear(); unlooked.set(at, { times: ((unlooked.get(at) || {}).times || 0) + 1, at: Date.now() }); };
async function lookUp(who, root, key, model, system, parts, opts, include = '') {      // include: what this maker has to be asked for by name to say which pages its model was shown
  const content = parts.map(p => p.text !== undefined ? { type: 'input_text', text: p.text } : { type: 'input_image', image_url: p.b64 ? b64url(p) : p.url });
  const body = { model, input: [{ role: 'system', content: system + '\n\n' + opts.web }, { role: 'user', content }], tools: [{ type: 'web_search' }], max_tool_calls: WEB.searches + WEB.reads, max_output_tokens: opts.most || ALLOWS.room, store: false, ...(include ? { include: [include] } : {}), ...(opts.effort ? { reasoning: { effort: opts.effort } } : {}) };
  const send = () => askLong(root + '/responses', { headers: { authorization: 'Bearer ' + key }, ms: opts.ms, shape: 'responses', hears: opts.hears, plain: body, body: { ...body, stream: true } });
  let r = await send();
  if (roomy(r) && body.max_output_tokens > ALLOWS.small) { body.max_output_tokens = ALLOWS.small; r = await send(); }
  const chosen = () => ['max_tool_calls', 'reasoning', 'include'].filter(k => body[k]), named = k => JSON.stringify(r.data || '').includes(k);
  while ([400, 422].includes(r.status) && chosen().length && !troubleOf(400, r.data)) { const k = chosen().find(named); if (!k && /web_search(?!_call)/.test(JSON.stringify(r.data || ''))) break; delete body[k || chosen()[0]]; r = await send(); }      // a choice this model does not take, the one its refusal names first: asked again without it. Where it names the tool itself, nothing helps
  const out = r.data && Array.isArray(r.data.output) ? r.data.output.filter(Boolean) : null;
  if ((r.status === 200 && !out) || ([400, 404, 405, 415, 422, 501].includes(r.status) && !troubleOf(r.status, r.data))) return null;
  // the words after its last look are the answer, each page it cites with the place in them where it does
  const calls = (out || []).filter(x => x.type === 'web_search_call'), after = (out || []).lastIndexOf(calls[calls.length - 1]), said = from => (out || []).slice(from + 1).filter(x => x.type === 'message').flatMap(x => x.content || []).map(c => ({ text: String((c && (c.text || c.refusal)) || ''), notes: (c && c.annotations) || [] }));
  const is = said(after).some(c => c.text.trim()) ? said(after) : said(-1), found = []; let at = 0;
  for (const c of is) { for (const n of c.notes) if (n && n.type === 'url_citation') found.push({ url: n.url, title: n.title, ...(n.end_index > 0 ? { at: at + N(n.end_index) } : { seen: true }) }); at += [...c.text].length; }
  const u = (r.data && r.data.usage) || {}, d = u.input_tokens_details || {}, took = used(u.input_tokens, u.output_tokens, { cached: d.cached_tokens, wrote: d.cache_write_tokens ?? d.cache_creation_tokens }), what = x => (x.action || {}).type || 'search';
  const searches = N((u.server_side_tool_usage_details || {}).web_search_calls || 0) || calls.filter(x => what(x) === 'search').length; if (took && searches) took.searches = searches;
  const opened = [...calls.filter(x => what(x) !== 'search' && x.action.url).map(x => ({ url: x.action.url, seen: true, read: true })), ...calls.flatMap(x => (x.action && x.action.sources) || []).filter(s => s && s.url).map(s => ({ url: s.url, title: s.title, seen: true })), ...found.filter(f => f.seen)], { text, pages } = webpages.marked(is.map(c => c.text).join(''), [...found, ...opened], calls.length > 0);      // (one listed with no place in the words is one it was shown)
  const short = shortOf(r, ((r.data || {}).incomplete_details || {}).reason);
  return text.trim() ? { text, used: took, ...(short ? { short } : {}), ...(calls.length ? { web: true, pages, opened } : {}) }
    : { ...fault(r.status === 200 ? 500 : r.status, who, r.data, r.status === 200 ? (r.data.incomplete_details || {}).reason || r.data.status || '' : undefined), ...(took ? { used: took } : {}) };
}
// looks: how it looks things up: 'responses', as above, or the name of a tool of the same chat (OpenRouter's). shows: `include`, above
const openaiLike = (who, env, url, keep, order, tokens, draws, films, { via: call = call0, exact = false, batches = false, edits = '', looks = '', shows = '' } = {}) => ({
  who, video: false, inline: 15 * MB, total: 24 * MB, url: true, formats: null, draws: !!draws, films: !!films, web: !!looks,
  chat: id => keep(String(id)),          // whether a model of this service answers intents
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
    if (!model) return { error: Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no {model} that makes pictures", who) };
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
    if (!model) return { error: Sx('SayYourKeyOffersNoModelThatMakesVideo9wf9', "Your {} key offers no {model} that makes video", who) };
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
    const all = r.data.data.filter(m => m && m.id).map(m => ({ id: String(m.id), created: N(m.created) || 0, name: '', last: retirement.dayOf(m.shutdown_date) })), any = (pats, id) => !!pats && pats.some(x => x.test(id));
    return { chat: all.filter(m => keep(m.id)), image: all.filter(m => any(draws, m.id)), video: all.filter(m => any(films, m.id)), days: r.data.data.some(m => m && 'shutdown_date' in m) };      // days: it says of each the day it ends (OpenAI), so none ends unsaid
  },
  // whether its maker knows no model of this id any more
  async gone(key, id) { return (await call(base(env, url) + '/models/' + encodeURIComponent(id), { headers: { authorization: 'Bearer ' + key } })).status === 404; },
  // A question that can wait (@Batch): OpenAI's Batch API takes a file of requests, one a line, and hands back a file of
  // answers within a day, at its batch price. One question is one line. { id } or { error }; then { pending }, { text, used } or { error }
  ...(batches ? { batch: {
    async submit(key, model, system, parts) {
      const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: p.b64 ? b64url(p) : p.url } });
      const line = JSON.stringify({ custom_id: 'mench', method: 'POST', url: '/v1/chat/completions', body: { model, messages: [{ role: 'system', content: system }, { role: 'user', content }], [tokens]: ALLOWS.room, response_format: { type: 'json_object' } } });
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
      const u = body.usage || {}, d = u.prompt_tokens_details || u.input_tokens_details || {}, short = shortOf(null, body.choices[0].finish_reason);
      return { ...(short ? { short } : {}), text, used: used(u.prompt_tokens ?? u.input_tokens, u.completion_tokens ?? u.output_tokens, { cached: d.cached_tokens, wrote: d.cache_write_tokens ?? d.cache_creation_tokens }) };
    } } } : {}),
  async ask(key, model, system, parts, opts = {}) {      // opts: what its member chose (harness.asking): most, the room for the answer in tokens; effort; ms, how long it is waited for. words: plain words come back, and no JSON. web: it may look things up, and what it is told of that
    const root = base(env, url), at = root + ' ' + model, may = !!(opts.web && looks && looksAt(at)); if (may && looks === 'responses') { const r = await lookUp(who, root, key, model, system, parts, opts, shows); if (r) { if (!r.error) looked(at, true); return r; } }
    const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: p.b64 ? b64url(p) : p.url } }), asIs = [{ role: 'system', content: system }, { role: 'user', content }], tool = may && looks !== 'responses';
    const body = { model, messages: tool ? [{ role: 'system', content: system + '\n\n' + opts.web }, asIs[1]] : asIs, ...(tool ? { tools: [{ type: looks }] } : {}), [tokens]: opts.most || ALLOWS.room, ...(opts.words ? {} : { response_format: { type: 'json_object' } }), ...(opts.effort ? { reasoning_effort: opts.effort } : {}) };      // room for a model that thinks before it writes: its thinking is counted against the same number
    const send = () => call !== call0 ? call(base(env, url) + '/chat/completions', { method: 'POST', ms: opts.ms || ALLOWS.wait, headers: { authorization: 'Bearer ' + key }, body }) : askLong(base(env, url) + '/chat/completions', {      // (an address somebody typed is asked through its own guard, outbound.js)
      headers: { authorization: 'Bearer ' + key }, ms: opts.ms, shape: 'openai', hears: opts.hears, plain: body, body: { ...body, stream: true, stream_options: { include_usage: true } } });
    let r = await send();
    if (roomy(r) && body[tokens] > ALLOWS.small) { body[tokens] = ALLOWS.small; r = await send(); }      // a model that cannot write that much: asked with less room
    if (r.status === 400 && body.reasoning_effort) { delete body.reasoning_effort; r = await send(); }      // a model that takes no such choice: asked again without it, and it thinks as it always does
    if (r.status === 400 && body.response_format) { delete body.response_format; r = await send(); }      // a model without a JSON mode: asked again, in words alone
    if ([400, 404].includes(r.status) && body.tools && !troubleOf(r.status, r.data)) { delete body.tools; body.messages = asIs; if (!opts.words) body.response_format = { type: 'json_object' }; r = await send(); }      // one that takes no tool: asked again without it
    const said = ((r.status === 200 || r.cut) && r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message) || {}, notes = (said.annotations || []).map(n => (n && n.url_citation) || n).filter(n => n && n.url), text = String(said.content || '');
    const u = (r.data && r.data.usage) || {};               // prompt_tokens and completion_tokens (the reasoning is counted in the second)
    // what was read from the maker's cache is part of prompt_tokens, and so is what was written to it, where a maker charges for that
    const d = u.prompt_tokens_details || u.input_tokens_details || {};
    const took = used(u.prompt_tokens ?? u.input_tokens, u.completion_tokens ?? u.output_tokens, { cached: d.cached_tokens, wrote: d.cache_write_tokens ?? d.cache_creation_tokens, ...(exact ? { cost: u.cost } : {}) }), searches = N((u.server_tool_use_details || u.server_tool_use || {}).web_search_requests || 0), whole = text.trim(), short = shortOf(r, (((r.data || {}).choices || [])[0] || {}).finish_reason);
    if (took && searches) took.searches = searches;
    if (whole && may) looked(at, !!body.tools);
    const found = notes.map(n => ({ url: n.url, title: n.title, ...(n.end_index > 0 ? { at: N(n.end_index) } : { seen: true }) }));
    if (whole && body.tools && (searches || found.length)) return { ...webpages.marked(text, found, searches > 0), used: took, ...(short ? { short } : {}), web: true, opened: found.filter(f => f.seen) };
    return whole ? { text, used: took, ...(short ? { short } : {}) } : { ...fault(r.status === 200 ? 500 : r.status, who, r && r.data, r.status === 200 ? (((r.data || {}).choices || [])[0] || {}).finish_reason || '' : undefined), ...(took ? { used: took } : {}) };
  }
});

// Each AI app the code can speak to, by its id on the ledger. An app listed under @AIApps that is not here can be
// followed but not connected yet. `inline`: the largest photo sent as bytes; `total`: all the bytes of one question;
// `url`: whether it fetches a photo by its address; `formats`: the photo types it reads, when it does not read them all.
const SERVICES = {
  [ID.CLAUDE]: {                                                 // @Claude
    who: Sx.late(() => Sx('SayAnthropic', "{Anthropic}")), where: Sx.late(() => Sx('SayUnderAPIKeys9fa5', "{}, under API keys", 'console.anthropic.com')), starts: 'sk-ant-', video: false, inline: 3.7 * MB, total: 22 * MB, url: true, formats: null,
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
    async gone(key, id) { return (await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/models/' + encodeURIComponent(id), { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } })).status === 404; },
    // A question that can wait (@Batch): Anthropic's Message Batches take the same request as a message does and answer
    // within a day, at the batch price. One question is one request, so its results are one line. { id } or { error };
    // then { pending }, { text, used } or { error }
    batch: {
      async submit(key, model, system, parts) {
        const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image', source: p.b64 ? { type: 'base64', media_type: p.type, data: p.b64 } : { type: 'url', url: p.url } });
        const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/messages/batches', { method: 'POST', ms: 60000, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
          body: { requests: [{ custom_id: 'mench', params: { model, max_tokens: ALLOWS.room, system, messages: [{ role: 'user', content }] } }] } });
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
        const text = (Array.isArray(msg.content) ? msg.content : []).filter(c => c.type === 'text').map(c => c.text).join(''), u = msg.usage || {}, short = shortOf(null, msg.stop_reason);
        if (!text.trim()) return { error: 'empty' };
        return { ...(short ? { short } : {}), text, used: used(N(u.input_tokens || 0) + N(u.cache_creation_input_tokens || 0) + N(u.cache_read_input_tokens || 0), u.output_tokens, { cached: u.cache_read_input_tokens, wrote: u.cache_creation_input_tokens }) };
      }
    },
    web: true,                                               // it can search the web and read pages itself (Anthropic's own tools)
    code: true,                                              // and run code in Anthropic's own sandbox (its code execution tool)
    async ask(key, model, system, parts, opts = {}) {
      const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image', source: p.b64 ? { type: 'base64', media_type: p.type, data: p.b64 } : { type: 'url', url: p.url } });
      // its own tools, run by Anthropic and not here: the web, and code in Anthropic's sandbox. The tool's name and version are
      // as Anthropic's page gave them in December 2026; no beta header is asked for.
      let web = opts.web || '';
      const tools = () => [...(web ? [{ type: 'web_search_20250305', name: 'web_search', max_uses: WEB.searches }, { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: WEB.reads, max_content_tokens: WEB.pageTokens, citations: { enabled: true } }] : []),
        ...(opts.code ? [{ type: 'code_execution_20250825', name: 'code_execution' }] : [])];
      // Where the same question is sent again within minutes (an answer that acts through a connection, round after
      // round), the rules and the question are marked for Anthropic's cache: written once at a little more than the
      // input price, then read at a fraction of it. A question asked once is not marked, so it pays nothing more.
      if (opts.cache) parts.forEach((p, i) => { if (p.cache && content[i]) content[i].cache_control = { type: 'ephemeral' }; });
      const sys = () => { const rules = web ? system + '\n\n' + web : system; return opts.cache ? [{ type: 'text', text: rules, cache_control: { type: 'ephemeral' } }] : rules; };
      const messages = [{ role: 'user', content }], sum = { input: 0, output: 0, searches: 0, cached: 0, wrote: 0, runs: 0 };
      let r = null, blocks = [], container = '', effort = opts.effort || '', room = opts.most || ALLOWS.room, looked = false;      // looked: it searched the web or read a page of it
      for (let turn = 0; turn < (tools().length ? WEB.turns : 1); turn++) {
        // what its member chose (harness.asking): the room for the answer, how long it is waited for, and how hard it is asked to
        // think (output_config.effort). A model that takes no such choice refuses the request: it is asked again without it
        const plain = () => ({ model, max_tokens: room, system: sys(), messages, ...(tools().length ? { tools: tools() } : {}), ...(container ? { container } : {}), ...(effort ? { output_config: { effort } } : {}) });
        const send = () => askLong(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/messages', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, ms: opts.ms, shape: 'claude', hears: opts.hears, plain: plain(), body: { ...plain(), stream: true } });
        r = await send();
        if (roomy(r) && room > ALLOWS.small) { room = ALLOWS.small; r = await send(); }
        if (r.status === 400 && effort) { effort = ''; r = await send(); }
        if (r.status === 400 && web && !turn && !troubleOf(400, r.data)) { web = ''; r = await send(); }      // a model that looks nothing up: asked again without it
        const u = (r.data && r.data.usage) || {};           // input_tokens leaves out what was written to or read from the cache: all three are input
        sum.input += N(u.input_tokens || 0) + N(u.cache_creation_input_tokens || 0) + N(u.cache_read_input_tokens || 0); sum.output += N(u.output_tokens || 0);
        sum.cached += N(u.cache_read_input_tokens || 0); sum.wrote += N(u.cache_creation_input_tokens || 0);
        sum.searches += N((u.server_tool_use || {}).web_search_requests || 0); sum.runs += N((u.server_tool_use || {}).code_execution_requests || 0);
        const came = (r.status === 200 || r.cut) && r.data && Array.isArray(r.data.content) ? r.data.content : [];
        blocks = came.length && blocks.length && JSON.stringify(came[0]) !== JSON.stringify(blocks[0]) ? [...blocks, ...came] : came;      // a turn taken up again goes on where it paused, or is said from its beginning
        if (blocks.some(c => c && c.type === 'server_tool_use' && /^web_/.test(String(c.name)))) looked = true;
        if (r.data && r.data.container && r.data.container.id) container = String(r.data.container.id);      // the sandbox its code ran in: named again when a paused turn goes on, so its files are still there
        if (!(r.status === 200 && r.data && r.data.stop_reason === 'pause_turn')) break;
        messages.splice(1, 1, { role: 'assistant', content: blocks });      // a long search or run paused: sent back as it stands, and it goes on
      }
      let after = -1; blocks.forEach((c, i) => { if (/_tool_result$/.test(String(c.type))) after = i; });      // what it said before its last search or read is not the answer
      const pieces = blocks.filter((c, i) => c.type === 'text' && i > after), is = pieces.some(c => c.text) ? pieces : blocks.filter(c => c.type === 'text');
      // the pages it cites, each with the piece of its words that draws on it: one a search found says its address, one it read says which of those it was
      const read = blocks.filter(c => c.type === 'web_fetch_tool_result' && c.content && c.content.url).map(c => ({ url: c.content.url, title: (c.content.content || {}).title || '', read: true }));
      const seen = [...read, ...blocks.filter(c => c.type === 'web_search_tool_result' && Array.isArray(c.content)).flatMap(c => c.content).filter(x => x && x.url).map(x => ({ url: x.url, title: x.title }))];
      const page = c => { if (c.url) return c; const same = read.filter(p => p.title && p.title === c.document_title); return same.length === 1 ? same[0] : read[c.document_index] || { url: '' }; };
      const { text, pages } = webpages.woven(is.map(c => ({ text: String(c.text || ''), cites: (c.citations || []).map(page) })), seen);
      const got = used(sum.input, sum.output, { cached: sum.cached, wrote: sum.wrote });
      if (got && sum.searches) got.searches = sum.searches;
      if (got && sum.runs) got.runs = sum.runs;
      const short = shortOf(r, r && r.data && r.data.stop_reason);
      return text.trim() ? { text, used: got, ...(short ? { short } : {}), ...(looked ? { web: true, pages, opened: seen } : {}) } : { ...fault(r && r.status === 200 ? 500 : r ? r.status : 0, 'Anthropic', r && r.data, r && r.status === 200 ? (r.data && r.data.stop_reason) || '' : undefined), ...(got ? { used: got } : {}) };
    }
  },
  [ID.CHATGPT]: { ...openaiLike(Sx.late(() => Sx('SayOpenAI9wo9', "{OpenAI}")), 'AI_BASE_CHATGPT', 'https://api.openai.com/v1', id => /^(gpt-|o\d|chatgpt-)/.test(id) && !/(audio|realtime|image|tts|transcribe|embedding|moderation|search|instruct|codex)/.test(id) && !SPOKEN.test(id), [/^gpt-5(?!.*(mini|nano))/, /^gpt-4o$/, /^gpt-/], 'max_completion_tokens', [/^gpt-image.*flare/, /^gpt-image-(?!.*mini)/, /^gpt-image/, /^dall-e-3/], null, { batches: true, edits: 'list', looks: 'responses', shows: 'web_search_call.action.sources' }),
    where: Sx.late(() => Sx('SayUnderAPIKeys9fa5', "{}, under API keys", 'platform.openai.com')), starts: 'sk-' },      // @ChatGPT
  [ID.GROK]: { ...openaiLike(Sx.late(() => Sx('SayXAI3c03', "{xAI}")), 'AI_BASE_GROK', 'https://api.x.ai/v1', id => /^grok/.test(id) && !/(image|imagine|vision)/.test(id) && !SPOKEN.test(id), [/^grok-(?!.*(mini|fast))/, /^grok/], 'max_tokens', [/^grok-imagine-image(?!.*video)/, /^grok-.*image/], [/^grok-imagine-video(?!.*lite)/, /^grok-imagine-video/, /^grok-.*video/], { edits: 'one', looks: 'responses' }),
    where: Sx.late(() => Sx('SayUnderAPIKeys9fa5', "{}, under API keys", 'console.x.ai')), starts: 'xai-', formats: ['image/jpeg', 'image/png'] },      // @Grok: JPEG and PNG only
  // @Muse: Meta's Muse models, through the Meta Model API, which speaks OpenAI's Chat Completions. Pictures by Muse Image.
  muse: { ...openaiLike(Sx.late(() => Sx('SayMeta', "{Meta}")), 'AI_BASE_MUSE', 'https://api.meta.ai/v1', id => /^muse-(spark|wonder|ember)/.test(id) && !/(contributor|image|voice|transcribe)/.test(id) && !SPOKEN.test(id), [/^muse-wonder/, /^muse-spark/, /^muse/], 'max_completion_tokens', [/^muse-image/], null, { edits: 'file', looks: 'responses' }),
    where: Sx.late(() => Sx('SayUnderAPIKeys9fa5', "{}, under API keys", 'dev.meta.ai')), starts: '' },
  // @OpenRouter: the models of every maker through one key, by OpenRouter, which speaks OpenAI's Chat Completions. Its
  // list of models is the same for every key and names each model's prices, so a key is tried where OpenRouter says
  // whose it is (GET /key), and what an answer cost is what OpenRouter says it charged for it (usage.cost). `open`: the
  // ledger does not mirror its list. A member chooses the model their connection answers with, and a model becomes a
  // version on the ledger, with its prices, the first time it answers.
  openrouter: (() => {
    const root = () => base('AI_BASE_OPENROUTER', 'https://openrouter.ai/api/v1'), auth = key => ({ authorization: 'Bearer ' + key });
    const svc = openaiLike(Sx.late(() => Sx('SayOpenRouter8gl4', "{OpenRouter}")), 'AI_BASE_OPENROUTER', 'https://openrouter.ai/api/v1', () => true, [/^openrouter\/auto$/], 'max_tokens', null, null, { exact: true, looks: 'openrouter:web_search' });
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
    return { ...svc, catalog: undefined, open: true, where: Sx.late(() => Sx('SayUnderKeys7c16', "{}, under Keys", 'openrouter.ai')), starts: 'sk-or-',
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
  [ID.GEMINI]: {                                                 // @GeminiAI: the one that watches video
    who: Sx.late(() => Sx('SayGoogle', "{Google}")), where: Sx.late(() => Sx('SayUnderGetAPIKey6p50', "{}, under Get API key", 'aistudio.google.com')), starts: 'AIza', video: true, inline: 15 * MB, total: 15 * MB, url: false, formats: null,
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
    async gone(key, id) { return (await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models/' + encodeURIComponent(id), { headers: { 'x-goog-api-key': key } })).status === 404; },
    draws: true, films: true,
    async pickMedia(key, kind, ledger) {
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta');
      const list = async () => { const r = await call(root + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } }); return r.status === 200 && r.data && Array.isArray(r.data.models) ? r.data.models.map(m => String(m.name).replace(/^models\//, '')) : null; };
      return drawModel('Google:' + kind, key, list, kind === 'video' ? [/omni(?!.*lite)/, /omni/, /veo/] : [/nano-banana-\d(?!.*lite)/, /flash-image(?!.*lite)/, /-image(?!.*lite)/, /image|banana/], ledger);
    },
    async draw(key, prompt, model, of = null) {              // of: a picture there is, to change: it goes with the words
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta');
      if (!model) return { error: Sx('SayYourGoogleKeyOffersNoModelThatMakesPictures0o0e', "Your {Google} key offers no {model} that makes pictures") };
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
      if (!model) return { error: Sx('SayYourGoogleKeyOffersNoModelThatMakesVideo2kcg', "Your {Google} key offers no {model} that makes video") };
      let r = null, out = null;
      const long = '\n\n' + Sx('SayLengthAboutSeconds9kd0', "Length: about {} seconds.", want), film = of && of.kind === 'video';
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
      if (!bytes) return { error: Sx('SayTheVideoWasMadeButCouldNotBeFetchedFromGoogl77nq', "The video was made but could not be fetched from {Google}") };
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
    // It opens the pages whose addresses stand in the question, and searches for none: Google lets what its search finds be shown to nobody
    // but whoever asked, and kept nowhere, and an answer here is kept, for whoever may read it
    opens: true,
    async ask(key, model, system, parts, opts = {}) {
      const content = parts.map(p => p.text !== undefined ? { text: p.text } : p.uri ? { fileData: { mimeType: p.type, fileUri: p.uri } } : { inlineData: { mimeType: p.type, data: p.b64 } });
      // With code execution Google runs the code the model writes and hands it the result, inside the one request: the parts then
      // hold the code and what it printed between the words. A JSON-only reply is not asked for beside a tool, so the protocol's
      // JSON is read out of the words, as for every service that has no such setting. what its member chose (harness.asking): the
      // room for the answer, how long it is waited for, and how hard it is asked to think (thinkingConfig.thinkingLevel). A model
      // that takes no such choice refuses the request: it is asked again without it
      let opens = opts.opens || '';
      const send = (effort, room) => askLong(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models/' + encodeURIComponent(model) + ':streamGenerateContent?alt=sse', { headers: { 'x-goog-api-key': key }, ms: opts.ms, shape: 'gemini', hears: opts.hears,
        body: { systemInstruction: { parts: [{ text: opens ? system + '\n\n' + opens : system }] }, contents: [{ role: 'user', parts: content }], ...(opts.code || opens ? { tools: [...(opts.code ? [{ codeExecution: {} }] : []), ...(opens ? [{ urlContext: {} }] : [])] } : {}),
          generationConfig: { maxOutputTokens: room, ...(opts.code || opens || opts.words ? {} : { responseMimeType: 'application/json' }), ...(effort ? { thinkingConfig: { thinkingLevel: effort } } : {}) } } });
      let room = opts.most || ALLOWS.room, r = await send(opts.effort || '', room);
      if (roomy(r) && room > ALLOWS.small) r = await send(opts.effort || '', room = ALLOWS.small);
      if (r.status === 400 && opens && !troubleOf(400, r.data)) { opens = ''; r = await send(opts.effort || '', room); }      // a model that opens no page: asked again without it
      if (r.status === 400 && opts.effort) r = await send('', room);
      const read = (((((r.data || {}).candidates || [])[0] || {}).urlContextMetadata || {}).urlMetadata || []).filter(x => x && x.retrievedUrl && /SUCCESS$/.test(String(x.urlRetrievalStatus))).map(x => ({ url: x.retrievedUrl, seen: true, read: true }));
      const got = (r.status === 200 || r.cut) && r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content ? r.data.candidates[0].content.parts || [] : [];
      const ran = p => !!(p.codeExecutionResult || p.code_execution_result);
      let after = -1; got.forEach((p, i) => { if (ran(p)) after = i; });      // what it said before its last run is not the answer
      const said = (from) => got.filter((p, i) => !p.thought && i > from).map(p => p.text || '').join('');
      const text = said(after).trim() ? said(after) : said(-1);
      const u = (r.data && r.data.usageMetadata) || {};     // the thinking is billed as output; what its tool handed back to it, as input
      const took = used(N(u.promptTokenCount || 0) + N(u.toolUsePromptTokenCount || 0), N(u.candidatesTokenCount || 0) + N(u.thoughtsTokenCount || 0), { cached: u.cachedContentTokenCount }), runs = got.filter(ran).length;
      if (took && runs) took.runs = runs;
      const short = shortOf(r, (((r.data || {}).candidates || [])[0] || {}).finishReason);
      return text.trim() ? { text, used: took, ...(short ? { short } : {}), ...(read.length ? { web: true, ...webpages.marked(text, read), opened: read } : {}) } : { ...fault(r.status === 200 ? 500 : r.status === 400 ? 401 : r.status, 'Google', r && r.data, r.status === 200 ? ((((r.data || {}).candidates || [])[0] || {}).finishReason) || '' : undefined), ...(took ? { used: took } : {}) };
    }
  }
};

// The answer an AI was asked for, read from what it wrote (answer.js)
const planOf = (raw, kinds) => standard.planOf(raw, kinds, { pictures: MEDIA.pictures, videos: MEDIA.videos, seconds: clip });
const clock = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

// A Follow link that keeps keys. Its value is {"c": [the member's connections to the app, in order]}, each
// {"i": its id, "k": the key, "m": the model, "n": the name its member gave it, "t": when it was made}. The oldest are written as {"k": the key, "m": the model}, one connection, which reads as the first.
const connsOf = v => { let j = null; try { j = JSON.parse(v); } catch (e) { return []; }
  if (!j) return [];
  if (Array.isArray(j.c)) return j.c.filter(c => c && c.k).map((c, n) => ({ i: String(c.i || n + 1), k: String(c.k), m: String(c.m || ''), n: String(c.n || ''), t: Number(c.t) || 0 }));
  return j.k ? [{ i: '1', k: String(j.k), m: String(j.m || ''), n: '', t: 0 }] : []; };
/* ---------- an AI app the ledger gives an address ----------
   Any service that speaks OpenAI's Chat Completions is an AI app once the ledger says where it is: an entity under @AIApps
   whose link under @AIEndpoint holds its address (a field of the profile every AI app takes, typed by an administrator in
   that app's editor). Nothing here names such a service: adding one is adding an entity. Where the app is placed under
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
  const none = () => ({ error: Sx('SayThisConnectionHoldsNoAddressToAskRemoveItAnd2jme', "This {connection} holds no address to ask. Remove it, and connect again with the address of your service") });
  const svc = { ...openaiLike(who, '', 'https://address.invalid', WRITES_TEXT, [], 'max_tokens'), catalog: undefined, open: true, own: true, where: '', starts: '',
    models: async k => { const t = to(k); return t ? t.svc.models(t.key) : none(); },
    ask: async (k, ...rest) => { const t = to(k); return t ? t.svc.ask(t.key, ...rest) : none(); },
    pickMedia: async () => '', draw: async () => none(), film: async () => none(),
    hostOf: k => { const t = String(k), i = t.indexOf(' '); try { return i > 0 ? new URL(t.slice(0, i)).host : ''; } catch (e) { return ''; } } };
  if (owns.size > 200) owns.clear();
  owns.set(who, svc);
  return svc;
}

/* An answer a restart cut off. What the server that stops leaves at the intent of an answer still with its maker is the kind of
   trouble a @FailedAnswer link says (harness.js, stopSays):
     `again`      it is asked once more by the server that follows (cutRuns, askAgain, in the module below);
     `againloop`  the same, for an answer a loop's run asked for: it is asked again as that loop asks it (server.js, answersDue);
     `restart`    it is not asked again.
   These two rules need no ledger, so they stand here, where a test reads them (ai.again.test.js). */
const CUT = { again: 'again', loop: 'againloop', over: 'restart' };      // one not taken up soon (ALLOWS.again) is not asked again: its writer has moved on
const STOPPED = 'stopped', WAITS = 'waits';      // what stands at a loop for a model it left out because that has stopped answering (misses.js), and at an intent that asks so many that its writer says yes to the price first
// Which of the three one answer under way gets. a: { me, intent, once, plain } as answer() keeps it; rerun: the intents of the
// loops whose run this stop cut off.
//   An answer of its own to an intent is asked again, once. The orders of a ranking, the parts of a team, the steps of a
//   workflow, an answer on its way to a batch or back from one, and one that stood in for another belong to a run that is
//   not taken up in the middle; an intent written through a key is its program's to send again; and an answer already asked
//   again is not asked a third time.
//   An answer a loop asked for is asked again where the loop's run had ended. Where the run itself is cut off, the server
//   that follows makes the whole run again, and that run asks; and one whose run told its agent what cannot be told a
//   second time (me.loopOnce) is left.
const cutModel = m => String(m || '').replace(/\s+/g, '');      // a model as its intent names it: without a space (failedAt)
// The answers still on their way, of those asked: one that the ledger intents as not given since it was asked is over, though this server
// may be busy yet with what follows (another app in its place). A page that read the intent of it reads no more of it, so it is told so at once.
// `asked`: { app, model, since }; `rows`: the intents, { app, value, time }. The two clocks may differ by a quarter of a second
const stillComing = (asked, rows) => asked.filter(x => !rows.some(r => N(r.app) === x.app && harness.stopRead(r.value).model === cutModel(x.model) && new Date(r.time) >= x.since - 250));
const cutKind = (a, rerun = new Set()) => a.once || !a.plain ? CUT.over : !a.me.viaLoop ? CUT.again : a.me.loopOnce || !a.me.loopTag || rerun.has(N(a.intent.id)) ? CUT.over : CUT.loop;
// The intents to take up, as runs: one for a member, an intent and a kind (a loop's intent published by hand is answered as any
// intent is, so one intent can have a run of each). rows: { id, member, intent, app, value, domain, time, hashtag }, oldest first.
// → [{ member, site, intent, hashtag, loop, asks: [{ link, app, model, late }], twice: [the links that intent one of them a second time] }]
const cutGroups = (rows, now = Date.now()) => {
  const runs = new Map();
  for (const r of rows) { const { model, why: kind } = harness.stopRead(r.value);
    if ((kind !== CUT.again && kind !== CUT.loop) || !model) continue;      // (an intent that names no model is no answer to ask)
    const loop = kind === CUT.loop, k = r.member + ':' + r.intent + ':' + loop;
    if (!runs.has(k)) runs.set(k, { member: N(r.member), site: N(r.domain), intent: N(r.intent), hashtag: r.hashtag, loop, asks: [] });
    const run = runs.get(k);
    if (!run.asks.some(a => a.app === N(r.app) && a.model === model)) run.asks.push({ link: N(r.id), app: N(r.app), model, late: now - new Date(r.time).getTime() > ALLOWS.again });
    else run.twice = [...(run.twice || []), N(r.id)]; }
  return [...runs.values()];
};
const HOUR = require('./numbers')({ answers: 'AIAnswersAnHour', keys: 'AIKeysTriedAnHour', picks: 'AnswersPickedAnHour', talks: 'AssistantAnswersAnHour', drafts: 'DraftsReadAnHour',
  named: 'DraftsNamedAnHour' });
module.exports = ({ pool, q, pub, things = null, LIMITS, OPEN, GRANTED = () => 'false', readers = OPEN_TO_ALL, media, filesOf, filesAmong = async () => new Map(), context, settings, keepFile, bodies = async rows => new Map(rows.map(r => [String(r.id), r.body])), files: filesIn = async () => new Map(), openBody = async row => row.body, acts = null, pms = null, freeHandle, webPages = null, scores = null, admins = () => [], log = () => {}, alert = null, answered = null, writePool = null, home = () => ({ id: 1 }), tell = null, claims = null }) => {      // context: what an intent brings with it, and what an answer is told (context.js); bodies, files: the words of many intents as one member reads them, and what each of them shows; webPages: the pages of the web as entities (webpages.js); alert(site, me, rows): a spend alert, emailed (server.js); writePool: the connections answers are written through (below, wpool)
  const { Say, Refuse } = pub;
  // AI Features (apps/3895805.js): what a member's connected AI does for them by itself, each an entity under @AIFeatures and a
  // hidden type of link from the member to whoever does it for them, or to @AIFeatureOff
  const previewRules = require('./sendpreview');             // what a draft references, and the sizes of what it brings: what is said of an answer before it is asked for
  // Custom Agents with Agent Notebooks (apps/7694826.js): an entity its member made answers as an agent, with a model, a context and a notebook of its own
  const agentRules = require('./apps/7694826');
  const agents = agentRules({ q, idsOf, madeFrom: id => madeFrom(id), fromLines: ids => fromLines(ids), write: work => write(work), add: (...a) => add(...a), freeHandle, features: { resolve: (...a) => features.resolve(...a), choiceId: (...a) => features.choiceId(...a), choices: (...a) => features.choices(...a) },
    readAs: (row, me) => readAs(row, me), keep: (site, me, o) => kept(site, me, o), forAlone: me => forAlone(me), kindIds: () => contextKinds(), publish: (site, me, text) => pub.publish(pool, q, { site, me, text }), ENTITY, VOID, Say, Refuse,
    paidAs: id => paidAs(id), context, log: line => log('[agents] ' + line),
    connections: async me => (acts && typeof pms.overview === 'function' ? (await pms.overview(me)).filter(c => c.own && c.ready).map(c => ({ id: c.id, handle: c.handle, name: c.name, service: c.service })) : []) });
  // Who answers as an agent for this member: an AI model they connected; where they have none, one shared with a space the agent is shared with
  async function agentDoer(me, ag) {
    const own = await agents.modelOf(me, ag); if (own || !(ag.spaces || []).length || me.viaKey || me.viaLoop) return own;
    const shared = await sharedFor(me, ag.spaces), all = await apps(), to = await agents.chosen(me, ag);
    // (what was chosen is an AI app, or one version of it: the app that lists it, and the name its maker gives the model)
    const [of] = to && !shared.has(to) ? await q(`SELECT lv.entity_in AS app, lu.value AS model FROM mench.links lu JOIN mench.entities v ON v.id = lu.entity_in AND ${BORN('v')} LIKE '%versions' JOIN mench.links lv ON lv.entity_out = v.id AND lv.type = lu.type AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE lu.entity_out = $1 AND lu.type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL LIMIT 1`, [to, INCLUDE]) : [], id = shared.has(to) ? to : of && shared.has(N(of.app)) ? N(of.app) : [...shared.keys()][0], app = all.find(a => a.id === id); if (!app) return null;
    return { app, model: of && N(of.app) === id ? String(of.model || '') : '', how: 'shared', handle: app.handle, name: app.name };
  }
  const featuresOf = require('./apps/3895805');
  const features = featuresOf({ q, idsOf, write: work => write(work), add: (...a) => add(...a), apps: () => apps(), connections: me => connections(q, me), versions: app => versions(app), auto: (me, weight) => autoPick(me, weight, { ask: false }), did: (me, ids) => didBy(me, ids), VOID, Say, Refuse });
  // the line that limits an intent to one member (;@Handle, as a private intent is written), or '' on a ledger that has no such
  // type of link: what an AI made of a member's draft is never kept where others could read it
  const forAlone = async me => { const mark = (await marks()).mark(ID.INCLUDES_ANY); return mark ? mark + me.handle : ''; };
  // what a new connection says of the member's default AI: { name (Default AI's own), now: { handle, name }, mine (this app is it), first (it became so by being the first) }
  async function defaultSays(me, app) {
    const d = await features.defaultOf(me).catch(() => null), [u] = await q(`SELECT name, handle FROM mench.entities WHERE id = $1`, [(await idsOf(q, ['defaultai'])).defaultai || 0]);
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
  // What each of these features did for a member in the last 30 days, from the intents it left: Map(the feature's id → { times, cost: US dollars, last })
  async function didBy(me, ids) {
    const f = await fields(), usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, out = new Map(); if (!ids.length) return out;
    for (const r of await q(`SELECT k.entity_in AS feature, count(*)::int AS times, max(c.time) AS last, coalesce(sum(n.v), 0)::float8 AS cost
        FROM mench.links k JOIN mench.links a ON a.intent_in = k.intent_in AND a.entity_in = $1 AND a.entity_out IS NULL AND a.intent_out IS NULL AND a.value = ANY($2) JOIN mench.chains c ON c.id = k.intent_in
          LEFT JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.links l WHERE l.intent_in = k.intent_in AND l.entity_in = $4 AND l.entity_out IS NULL AND l.intent_out IS NULL) n ON true
        WHERE k.entity_in = ANY($3::bigint[]) AND k.intent_in IS NOT NULL AND k.entity_out IS NULL AND k.intent_out IS NULL AND c.time >= now() - interval '30 days' GROUP BY 1`, [me.id, PAYS, ids, usd ? usd.id : 0])) out.set(N(r.feature), { times: N(r.times), cost: Math.round(N(r.cost) * 1e6) / 1e6, last: r.last });
    return out;
  }
  const RULES = new Set([...Object.values(harness.BORN), ...Object.values(guardRules.BORN), CUT.again, CUT.loop, STOPPED, WAITS, 'trial', 'lent']);      // what held an answer back that is no trouble: its member's own limit or rule, a restart after which it is asked again, a loop that leaves out what has stopped answering; and what is no answer: a trial, what another's key paid
  /* What came of the answers asked for in the last hours, by everybody (Test Cases, apps/3904955.journeys.js): `came`, how many seconds
     after its intent each arrived (null where the intent is older than that: a loop's, or a reply further down), and `missed`, each with what stopped it as the ledger has it (credit, busy, key, error ...). What a
     member's own limit or rule held back is neither: it did what they asked of it. */
  async function lately(hours = 24) {
    const [from] = await q(`SELECT id FROM mench.chains WHERE time > now() - make_interval(hours => $1) ORDER BY time LIMIT 1`, [hours]); if (!from) return { came: [], missed: [] };
    const came = await q(`SELECT DISTINCT ON (k.intent_in) CASE WHEN r.intent_out >= $1 THEN extract(epoch FROM a.time - n.time)::float8 END AS after FROM mench.links k JOIN mench.links r ON r.intent_in = k.intent_in AND r.type = $3 AND r.intent_out IS NOT NULL
      JOIN mench.chains a ON a.id = k.intent_in JOIN mench.chains n ON n.id = r.intent_out WHERE k.id >= $1 AND k.value = ANY($2) AND k.entity_out IS NULL AND k.intent_out IS NULL`, [from.id, PAYS, REPLY]);
    const type = (await idsOf(q, [harness.BORN.failed]).catch(() => ({})))[harness.BORN.failed];
    const missed = type ? await q(`SELECT l.value FROM mench.links l WHERE l.id >= $1 AND l.type = $2`, [from.id, type]) : [];
    return { came: came.map(r => (r.after === null ? null : N(r.after))), missed: missed.map(r => ({ kind: harness.stopRead(r.value).why })).filter(m => !RULES.has(m.kind)) };
  }
  // Guardrails (guard.js): what a member set in their @AIGuardrails profile, and the masks of one answer. Read before
  // anything is sent for them. Where it cannot be read nothing is sent: a rule is not skipped.
  const guard = guardRules({ q, idsOf, PLACED, log });
  // (a space keeps to what the spaces above it set)
  const guardOf = async (me, named = []) => { const set = await guard.of(me, [...new Set(named.flatMap(w => [w.id, ...spaces.above(spaces.held(), w.id)]))]); return { set, mask: guardRules.masker({ kinds: set.kinds, words: set.words }), field: k => (set.entities[k] || {}).name || '', born: k => guardRules.BORN[k] }; };
  // A link of the hidden type @FailedAnswer: the member at the intent an app was asked and did not answer, or a rule stopped.
  // `took`: { used, cost }, what its service had counted by then, which its member pays for as for any answer. Where the key was
  // another's, shared with the space the intent is for, what it took stands on a link of theirs (`payer`), since they pay for it.
  // With no intent (`intentId` 0) it is a question no intent asked, at the app itself: a new model tried, a reading for an AI feature
  const failedAt = async (site, me, intentId, appId, model, kind, took = null, payer = 0) => { try { const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!type) return;
    const said = took && took.used ? { input: took.used.input, output: took.used.output, cost: took.cost } : null, lent = !!said && !!payer && payer !== me.id;
    for (const [who, value] of [[me.id, harness.stopSays(model, kind, lent ? null : said)], ...(lent ? [[payer, harness.stopSays(model, 'lent', said)]] : [])])
      await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_out => $6, p_num => $7, p_value => $8)`, [site.id, me.id, type, who, intentId ? null : appId, intentId || null, appId, value]);
    stopMemo.delete(me.id); if (said) for (const id of [me.id, payer]) { paid.delete(id); eachPaid.delete(id); } } catch (e) { log('[ai] what stopped an answer to intent ' + intentId + ' was not noted: ' + String(e && e.message).slice(0, 120)); } };
  // Is this a model its maker offers no more? Asked only where it answered that it knows no such model: its list of models costs
  // nothing. { instead } says the same model as it is offered now, where a free or cheaper form of it is what ended
  const withdrawn = async (app, key, model, got) => { if (!got || got.how !== 'status 404' || !app.service.models) return null;
    const list = await app.service.models(key).catch(() => null), all = (list && !list.error && list.models) || []; if (!all.length || has(all, model)) return null;
    const plain = String(model).replace(/:[a-z]+$/i, ''); return { instead: plain !== model && all.includes(plain) ? plain : '' }; };
  // What one use of a version cost in US dollars: as its service said, or at the ledger's prices. Null where it has no price there
  const costNow = async (f, id, u, app = 0) => { if (!u || !f || !f.usd) return null; if (u.cost !== undefined) return u.cost;
    const p = await priceOf(f, id), s = u.searches ? await priceOf(f, app) : null, c = p && p.currency === N(f.usd.id) ? costOf(p, { ...u, searches: 0 }) : null; return c === null ? null : c + (s && s.search ? s.search * u.searches : 0); };
  const last = new Map();                                    // member:app → how the latest answer went, for the member's own eyes (kept in memory only)
  const asked = often();                                     // answers an hour for one member
  const tries = often();                                     // keys tried an hour for one member: a wrong key is not guessed at
  const picking = often();                                   // answers picked as the best, or let go, an hour for one member
  // An intent is one question, however many models it is asked of. The limit is 60 questions an hour for one member, and
  // counted once for every model asked, an intent that names every version (44) would take 44 of the 60. So everything one
  // intent sets off (each model, each part of a team, each step of a workflow, each order of a ranking) asks through one
  // turn, counted once. What it costs is held by the member's budgets, as it always was.
  const turnOf = me => harness.turn(() => asked(me.id, HOUR.answers));
  const manySays = () => Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl59xk', "That is a lot of questions in one hour. Try again a little later");

  // The AI apps the ledger gives an address: app id → the address under @AIEndpoint, or '' where the app is placed under
  // @AIEndpointOwn and each member gives their own.
  const endpoints = () => made('the addresses of the AI apps', async () => {
    const B = harness.BORN, at = await idsOf(q, [B.endpoint, B.endpointOwn]), by = new Map(), ids = Object.values(at);
    if (ids.length) for (const r of await q(`SELECT entity_in, entity_out, value FROM mench.links WHERE entity_in = ANY($1::bigint[]) AND type = ANY($2) AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [ids, PLACED])) {
      const app = N(r.entity_out);
      if (N(r.entity_in) === at[B.endpointOwn]) { if (!by.has(app)) by.set(app, ''); continue; }
      const address = outbound.endpoint(String(r.value || '').split('\n')[0]);
      if (address) by.set(app, address);
    }
    return by;
  });
  // The AI apps whose makers answer in batches (@Batch): app id → the share of its list price a batch costs, read from
  // the value of the link that places the app under @Batch ("50%").
  const batchOf = () => made('the batches of the AI apps', async () => {
    const id = (await idsOf(q, [harness.BORN.batch]))[harness.BORN.batch], by = new Map();
    if (id) for (const r of await q(`SELECT entity_out, value FROM mench.links WHERE entity_in = $1 AND type = ANY($2) AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [id, PLACED])) {
      const m = /^\s*(\d{1,3}(?:\.\d+)?)\s*%/.exec(String(r.value || '')), share = m ? N(m[1]) / 100 : NaN;
      if (share > 0 && share <= 1) by.set(N(r.entity_out), share);
    }
    return by;
  });
  // The code sandbox: the apps placed under @CodeSandbox on the ledger whose service here knows how to ask for its maker's
  // sandbox.
  const sandboxOf = () => made('the code sandboxes', async () => {
    const id = (await idsOf(q, [harness.BORN.sandbox]))[harness.BORN.sandbox], by = new Set();
    if (id) for (const r of await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = ANY($2) AND intent_in IS NULL AND intent_out IS NULL`, [id, PLACED])) by.add(N(r.entity_out));
    return by;
  });
  // The list of AI commands (harness.js): the entity @AIApps holds that was born @AICommands. The entities under it are what an
  // intent references beside its AI apps to change how they answer. Found by its birth.
  const commandsId = async () => N((await idsOf(q, [harness.BORN.commands]))[harness.BORN.commands]) || 0;
  // The AI apps as the ledger lists them, in its order, with whether this code can speak to each. After them, the AI
  // commands in their own order (`command`): a command is no app, and what each does is known by the handle it was born
  // with, as it was while they stood among the apps. The list of commands itself is neither, and is left out. An entity
  // the ledger places under both is said once, as the list of apps has it.
  // `beside`: a command that only says something beside an AI app (how heavy the intent is, what the model must be able
  // to do, how it is to answer, that a loop's answer is emailed). It is no AI app, so wherever AI apps are listed to be
  // connected, followed or asked (All Agents, Connectors, who to follow, the Agent Card) it is no entry of the list, and a
  // message or a ranking that names it alone names no AI app. A command this code knows nothing of is one: an entity placed
  // under @AICommands whose skill says what the model is told (commands.js). In an intent with no AI beside it, the writer's
  // Default AI answers.
  // `of`: the list of which one holds at a time, that the ledger places the command under (@AIAnswerLength): of two of them
  // in an intent, the one written last
  async function listsOfOne(ids) {
    const by = new Map(ids.map(id => [id, 0])), effort = (await idsOf(q, ['aireasoningeffort'])).aireasoningeffort || 0;
    for (const r of ids.length ? await q(`SELECT l.entity_out AS id, min(l.entity_in) AS list FROM mench.links l JOIN mench.links s ON s.entity_in = $3 AND s.entity_out = l.entity_in AND s.type = $2 AND s.intent_in IS NULL AND s.intent_out IS NULL
        WHERE l.entity_out = ANY($1::bigint[]) AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL GROUP BY 1`, [ids, INCLUDE, SINGLE]) : []) by.set(N(r.id), N(r.list));
    for (const [born, id] of Object.entries(await idsOf(q, Object.keys(harness.TWINS)))) if (effort && by.has(N(id))) by.set(N(id), N(effort));      // Deep Thinking and Quick Answer are two of the efforts, by an older name (TWINS)
    return by;
  }
  const apps = async () => (await made('the AI apps', appsRead)).map(a => ({ ...a }));
  async function appsRead() {
    const named = await endpoints(), given = u => named.has(N(u.id)) ? (named.get(N(u.id)) ? compatible(u.name || u.handle, named.get(N(u.id))) : ownAddress(u.name || u.handle)) : null;
    const list = await commandsId(), seen = new Set();
    const rows = (await q(`SELECT u.id, u.handle, ${BORN('u')} AS born, u.name, u.cover, u.bio, (l.entity_in = $3) AS command FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
        WHERE l.type = $2 AND l.entity_in = ANY($1::bigint[]) AND u.id <> $3 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY (l.entity_in = $3), ${ledgerOrder.UNDER('l')}`, [[AI_APPS, list].filter(Boolean), INCLUDE, list]))
      .filter(u => !seen.has(N(u.id)) && seen.add(N(u.id))), one = await listsOfOne(rows.filter(u => u.command).map(u => N(u.id)));
    const starts = new Set([harness.BORN.batch, harness.BORN.team, harness.BORN.flow, harness.BORN.sandbox, harness.BORN.rank, harness.BORN.auto, EVERY, 'defaultai', ...Object.keys(MAKES)]);      // what does something by itself, or has a flag of its own
    return rows.map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.bio || '', command: u.command === true || undefined, asks: harness.ASKS[u.born] || arenaRules.ASKS[u.born] || undefined, emails: u.born === harness.BORN.emails || undefined, beside: !!(harness.ASKS[u.born] || arenaRules.ASKS[u.born]) || u.born === harness.BORN.emails || (u.command === true && !starts.has(u.born) && N(u.id) !== ALL && !SERVICES[N(u.id)] && !SERVICES[u.born]) || undefined, of: (u.command === true && one.get(N(u.id))) || undefined, all: N(u.id) === ALL || undefined, every: u.born === EVERY || undefined, makes: MAKES[u.born] || undefined, auto: u.born === harness.BORN.auto || undefined, dflt: u.born === 'defaultai' || undefined, batch: u.born === harness.BORN.batch || undefined, team: u.born === harness.BORN.team || undefined, flow: u.born === harness.BORN.flow || undefined, sandbox: u.born === harness.BORN.sandbox || undefined, rank: u.born === harness.BORN.rank || undefined, born: u.born, service: SERVICES[N(u.id)] || SERVICES[u.born] || given(u) }));
  }
  // The versions of an app, as the ledger lists them: the entities under its list of versions (the entity under the app whose
  // handle ends in "Versions"), in the list's order, newest first. Each answers as one model: the model id is the value of
  // the link that lists it, or, for a version written as a model first answered, its name.
  //   listedOn   every one an app's list holds ('chat': its versions; 'image', 'video'), the ones their makers shut down among them: what those wrote is still an AI's
  //   versions, mediaOf   the ones it can be asked as today. One that took the place of others says which (`was`), so that whoever chose one of those is answered by it
  const retired = retirement({ q, write: work => write(work) });
  const listedOn = async (app, kind = 'chat') => (await made('the ' + kind + ' models of ' + app.id, () => kind === 'chat' ? versionsRead(app) : mediaRead(app, kind))).map(v => ({ ...v }));
  async function inUse(app, kind) {
    const list = await listedOn(app, kind), off = await retired.off(), was = id => [...off].filter(([, to]) => to === id).map(([old]) => old);
    return off.size ? list.filter(v => !off.has(v.id)).map(v => { const old = was(v.id); return old.length ? { ...v, was: old } : v; }) : list;
  }
  const versions = app => inUse(app, 'chat'), mediaOf = (app, kind) => inUse(app, kind);
  async function versionsRead(app) {
    return (await q(`SELECT u.id, u.handle, u.name, u.cover, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out
      JOIN mench.links lu ON lu.entity_in = v.id AND lu.type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.entities u ON u.id = lu.entity_out
      WHERE lv.entity_in = $1 AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lv.id, ${ledgerOrder.UNDER('lu')}`, [app.id, INCLUDE]))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', model: String(u.model || '') })).filter(v => v.model && !GENERIC(v.model));
  }
  // The models an app makes pictures or video with, as the ledger lists them: the entities under its list of image or video
  // models (@GrokImageModels, @GeminiAIVideoModels...), best first, each with its model id as the value of the link that lists it.
  async function mediaRead(app, kind) {
    return (await q(`SELECT u.id, u.handle, u.name, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out
      JOIN mench.links lu ON lu.entity_in = v.id AND lu.type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.entities u ON u.id = lu.entity_out
      WHERE lv.entity_in = $1 AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE $3 ORDER BY lv.id, ${ledgerOrder.UNDER('lu')}`, [app.id, INCLUDE, kind === 'video' ? '%videomodels' : '%imagemodels']))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, model: String(u.model || '') })).filter(v => v.model);
  }
  /* Who hears a reply to this intent, for the window of a reply, which says it before anything is written (page/composer.js).
       by       the AI that answers it, because it wrote the intent or the answer the intent is an idea of: null where a person did, or
                where the member has not connected it (`not`: that AI). The agent, where the answer was written as one
       others   the AIs that answered the same question for this member, each one press away
       off      the member chose that a reply asks only what it references
       intents    how many intents of the conversation the one that answers is told */
  const handleOf = async born => { const id = (await idsOf(q, [born]))[born], [u] = id ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [id]) : []; return u ? u.handle : ''; };
  async function whoHears(me, id) {
    const conns = me && me.id && !me.viaKey ? await connections(q, me) : []; if (!conns.length) return null;
    const over = await talk.up(id, 60), whole = over[0] && over[0].how === 'holds' ? over[0].id : 0, at = whole || N(id), all = await apps();
    const [p] = await q(`SELECT creator FROM mench.intents WHERE id = $1`, [N(id)]); if (!p) return null;
    const face = async ids => (ids.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`, [ids]) : []).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }));
    const plan = replying.plans([N(p.creator)], [...await writersOf([N(p.creator)], all), ...all.filter(a => a.service && a.id === N(p.creator)).map(a => ({ id: a.id, handle: a.handle, name: a.name, app: a.id, kind: 'chat', model: '', listed: true }))]);
    const theirs = await sharedFor(me, await spacesFor(me, at)), on = appId => conns.some(c => c.app === N(appId)) || theirs.has(N(appId));
    const w = plan.find(x => on(x.app)) || plan[0] || null, agent = w ? await agents.asked(me, 0, [], [N(id), at]).catch(() => null) : null;
    const [who] = agent ? [agent] : w ? await face([w.how === 'version' ? w.as || w.id : w.app]) : [], small = u => ({ handle: u.handle, name: u.name, cover: u.cover });
    // the question: what the answer answers; or this very intent, where a person wrote it
    const asked = w ? N((over[whole ? 1 : 0] || {}).id) : N(id);
    const rows = asked ? await q(`SELECT DISTINCT b.creator FROM mench.links r JOIN mench.intents b ON b.id = r.intent_in WHERE r.intent_out = $1 AND r.type = $2 AND r.entity_in IS NULL AND r.entity_out IS NULL AND b.id <> $5
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = b.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($4))`, [asked, REPLY, me.id, ASKS, at]) : [];
    const wrote = await writersOf(rows.map(r => N(r.creator)).filter(x => x !== N(p.creator)), all), others = [];
    for (const v of wrote) if (v.kind === 'chat' && v.listed && !others.some(o => o.id === v.id) && on(v.app)) others.push(v);
    return { by: w && on(w.app) && who ? small(who) : null, not: w && !on(w.app) && who ? small(who) : undefined, others: (await face(others.slice(0, 12).map(o => o.id))).map(small), none: await handleOf(harness.BORN.followUpsOff), off: !(await harnessOf(me)).followUps || undefined, intents: Math.min(talks.MOST.intents, over.filter(r => r.how !== 'holds').length + 1) };
  }
  // What the ledger says of the writers of intents that are replied to (replies.js): every list of an AI app that holds, or
  // ever held, one of them. Read from the chains, which keep a place that was taken back since: a version its app has
  // taken off its list still wrote its intents, and a reply to one of them is still a reply to that app. `listed`: on that
  // list today. `model`: the value of its newest place there, or its name, as the lists themselves have it.
  async function writersOf(ids, all) {
    const of = (all || []).filter(a => a.service).map(a => a.id);
    if (!ids.length || !of.length) return [];
    const rows = (await q(`SELECT DISTINCT ON (c.entity_out, c.entity_in) c.entity_out AS id, u.handle, u.name, lv.entity_in AS app, ${BORN('v')} AS list, coalesce(nullif(c.value, ''), u.name) AS model,
        EXISTS (SELECT 1 FROM mench.links lu WHERE lu.entity_in = c.entity_in AND lu.entity_out = c.entity_out AND lu.type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL) AS listed
      FROM mench.chains c JOIN mench.entities u ON u.id = c.entity_out JOIN mench.entities v ON v.id = c.entity_in
      JOIN mench.links lv ON lv.entity_out = v.id AND lv.type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE c.type = $3 AND c.entity_out = ANY($1::bigint[]) AND lv.entity_in = ANY($2::bigint[]) AND c.intent_in IS NULL AND c.intent_out IS NULL
        AND (${BORN('v')} LIKE '%versions' OR ${BORN('v')} LIKE '%imagemodels' OR ${BORN('v')} LIKE '%videomodels')
      ORDER BY c.entity_out, c.entity_in, c.id DESC`, [ids, of, INCLUDE]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, app: N(r.app), kind: /imagemodels$/.test(String(r.list)) ? 'image' : /videomodels$/.test(String(r.list)) ? 'video' : 'chat', model: String(r.model || ''), listed: r.listed === true }));
    // one its maker shut down is asked as the model that took its place (`as`), and as its app where none did
    const off = await retired.off(); if (!rows.some(r => off.has(r.id))) return rows;
    return Promise.all(rows.map(async r => { if (!off.has(r.id)) return r; const to = (await inUse(all.find(a => a.id === r.app), r.kind)).find(v => v.id === off.get(r.id)); return to ? { ...r, model: to.model, was: r.model, listed: true, as: to.id } : { ...r, listed: false }; }));
  }
  /* The models an intent names (rows of { id, name: its model id, app }) as they are asked today: one its maker shut down as the one that took
     its place, and where the ledger names none as the one its app answers with */
  async function asNow(named, all) {
    const off = await retired.off(); if (!named.some(v => off.has(N(v.id)))) return named;
    return Promise.all(named.map(async v => { if (!off.has(N(v.id))) return v; const to = (await versions(all.find(a => a.id === N(v.app)))).find(x => x.id === off.get(N(v.id))); return { ...v, name: to ? to.model : LATEST, gone: true, by: to ? to.name : '' }; }));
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
  /* A member's connection to an AI app. An entity of its own that its member names, made as every connection in Connectors
     is: placed under @Connections (Connections), under the AI app and under the site it was made on. Its key is the
     value of its link under @AIAPIKey, a private value; the model it answers with, the value of its link under the app.
     One for each AI app a member connects. Following the app is a thing apart: unfollowing it leaves the connection be. */
  const follows = (run, me, appId) => run(`SELECT id, value FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3 AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [FOLLOW, appId, me.id]);
  const at = async () => idsOf(q, ['PMSConnections', 'AIAPIKey']);
  const add = async (run, site, by, type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
    [N(site.id), by, type, c.entity_in ?? null, c.entity_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
  const live = (run, inId, outId) => run(`SELECT id FROM mench.links WHERE entity_in = $1 AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [inId, outId, INCLUDE]);
  // the member's connections, one for each AI app they connected (the newest, should there be two): { id, handle, name, cover, app, key, model, since }
  async function connections(run, me) {
    const a = await at(), all = (await apps()).filter(x => x.service);
    if (!me || !a.pmsconnections || !a.aiapikey || !all.length) return [];
    const rows = await run(`SELECT c.id, c.handle, c.name, coalesce(c.cover, '') AS cover, p.entity_in AS app, p.value AS model, k.value AS key, k.id AS keyed, (SELECT bc.time FROM mench.chains bc WHERE bc.id = c.id) AS since
      FROM mench.links l JOIN mench.entities c ON c.id = l.entity_out AND c.creator = $3
        JOIN mench.links p ON p.entity_out = c.id AND p.entity_in = ANY($4::bigint[]) AND p.type = $2 AND p.intent_in IS NULL AND p.intent_out IS NULL
        JOIN mench.links k ON k.entity_out = c.id AND k.entity_in = $5 AND k.type = $2 AND k.intent_in IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') <> ''
      WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY c.id DESC, k.id DESC`, [a.pmsconnections, INCLUDE, me.id, all.map(x => x.id), a.aiapikey]);
    const seen = new Set(), out = [];
    for (const r of rows) { if (seen.has(N(r.app))) continue; seen.add(N(r.app)); out.push({ id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, app: N(r.app), key: String(r.key), keyed: N(r.keyed), model: String(r.model || ''), since: r.since }); }
    return out;
  }
  // The member's key and model for an app, from their connection to it: { key, model, conn, handle, name }. Null when they have none.
  async function held(run, me, appId) {
    const c = (await connections(run, me)).find(x => x.app === N(appId));
    return c ? { key: c.key, model: c.model, conn: c.id, handle: c.handle, name: c.name } : null;
  }
  /* ---------- shared keys, and who an answer is billed to ----------
     A member shares a connection of theirs with a space by placing the space under the connection: a link only the
     connection's own maker writes, so nobody shares a key that is not theirs. An intent that names that space, written by
     somebody who opens it (spaces.js: placed in it, or in a space above it), is then answered with the shared key where its
     writer asks for that app or for @Auto. The key never leaves the server and is never shown, to the people of the space
     least of all. The answer says who asked, whose key paid, and who it is billed to, on its own intent: the cost counts
     against the budgets of the member whose key it is, and of the space. */
  // the spaces among these entities that this member opens, four at the most: [{ id, handle, name }]
  const spacesAmong = async (me, ids) => { const p = await spaces.now(), { opens } = await spaces.of(me); return [...new Set(ids.map(N))].filter(id => opens.has(id)).sort((a, b) => a - b).slice(0, 4).map(id => p.byId.get(id)).map(t => ({ id: t.id, handle: t.handle, name: t.name })); };
  // those an intent names
  const spacesFor = async (me, intentId) => (me ? spacesAmong(me, (await q(`SELECT DISTINCT entity_in FROM mench.links WHERE intent_in = $1 AND entity_in IS NOT NULL AND entity_out IS NULL AND intent_out IS NULL`, [intentId])).map(r => r.entity_in)) : []);
  // the connections shared with those spaces: app id → { key, model, conn, handle, name, shared: { owner: { id, handle }, space: { id, handle, name } } }.
  // The member's own shared connection comes first, then the oldest share.
  async function sharedFor(me, spaces) {
    const out = new Map(), a = await at(), all = (await apps()).filter(x => x.service);
    if (!me || !spaces.length || !a.pmsconnections || !a.aiapikey || !all.length) return out;
    const rows = await q(`SELECT s.entity_out AS wid, c.id, c.handle, c.name, c.creator, o.handle AS oh, p.entity_in AS app, p.value AS model, k.value AS key
      FROM mench.links s JOIN mench.entities c ON c.id = s.entity_in AND s.creator = c.creator
        JOIN mench.links cl ON cl.entity_in = $2 AND cl.entity_out = c.id AND cl.type = $3 AND cl.intent_in IS NULL AND cl.intent_out IS NULL
        JOIN mench.links p ON p.entity_out = c.id AND p.entity_in = ANY($4::bigint[]) AND p.type = $3 AND p.intent_in IS NULL AND p.intent_out IS NULL
        JOIN mench.links k ON k.entity_out = c.id AND k.entity_in = $5 AND k.type = $3 AND k.intent_in IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') <> ''
        JOIN mench.entities o ON o.id = c.creator
      WHERE s.entity_out = ANY($1::bigint[]) AND s.type = $3 AND s.intent_in IS NULL AND s.intent_out IS NULL ORDER BY (c.creator = $6) DESC, s.id, k.id DESC`, [spaces.map(w => w.id), a.pmsconnections, INCLUDE, all.map(x => x.id), a.aiapikey, me.id]);
    for (const r of rows) { if (out.has(N(r.app))) continue; const w = spaces.find(x => x.id === N(r.wid));
      out.set(N(r.app), { key: String(r.key), model: String(r.model || ''), conn: N(r.id), handle: r.handle, name: r.name || r.handle, app: N(r.app), id: N(r.id), shared: { owner: { id: N(r.creator), handle: r.oh }, space: { id: w.id, handle: w.handle, name: w.name } } }); }
    return out;
  }
  // the spaces a member may share a connection with (those they open), each with whether this connection is shared with it
  async function shares(me, name) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(name), h = app.service ? await held(q, me, app.id) : null, p = await spaces.now(), list = [...(await spaces.of(me)).opens].map(id => p.byId.get(id)).filter(t => !t.archived);
    if (!h || !list.length) return { ok: true, connected: !!h, spaces: [] };
    const on = new Set((await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND entity_out = ANY($2::bigint[]) AND type = $3 AND creator = $4 AND intent_in IS NULL AND intent_out IS NULL`, [h.conn, list.map(t => t.id), INCLUDE, me.id])).map(r => N(r.entity_out)));
    return { ok: true, connected: true, connection: { handle: h.handle, name: h.name }, spaces: list.sort((a, b) => a.name.localeCompare(b.name)).map(t => ({ handle: t.handle, name: t.name, cover: t.cover, shared: on.has(t.id) })) };
  }
  // share a connection with a space, or stop: { app, space, on }
  async function share(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Refuse(Sx('SayAKeyIsSharedByItsMemberSignedInOnTheSite3wg9', "A key is shared by its {member}, signed in on the {site}"));
    const app = await appFor(body.app), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    const w = spaces.find(await spaces.now(), body.space), mine = w && (await spaces.of(me)).opens.has(w.id);
    if (!mine) throw new Say(Sx('SayShareAKeyWithASpaceYouAreIn', "Share a key with {a space} you are in"));
    const on = body.on !== false;
    return write(async run => {
      const has = await run(`SELECT id FROM mench.links WHERE entity_in = $1 AND entity_out = $2 AND type = $3 AND creator = $4 AND intent_in IS NULL AND intent_out IS NULL`, [h.conn, w.id, INCLUDE, me.id]);
      if (on && !has.length) await add(run, site, me.id, INCLUDE, { entity_in: h.conn, entity_out: N(w.id) });
      if (!on) for (const l of has) await add(run, site, me.id, VOID, { voids: N(l.id) });
      log('[ai] member ' + me.id + (on ? ' shares' : ' no longer shares') + ' their connection to @' + app.handle + ' with the space @' + w.handle);
      return { ok: true, on, space: w.handle };
    });
  }
  // Who an answer is billed to: the entities its intent names that are placed under one of the lists under @AIBilledTo (a
  // space, a listing, an owner), three at the most: [{ id, handle, name }]
  async function billedOf(intentId) {
    const top = (await idsOf(q, [harness.BORN.billedTo]))[harness.BORN.billedTo]; if (!top) return [];
    return (await q(`SELECT u.id, u.handle, u.name, min(m.id) AS first FROM mench.links m JOIN mench.entities u ON u.id = m.entity_in
        JOIN mench.links pl ON pl.entity_out = u.id AND pl.type = ANY($3) AND pl.intent_in IS NULL AND pl.intent_out IS NULL
        JOIN mench.links tl ON tl.entity_out = pl.entity_in AND tl.entity_in = $2 AND tl.type = ANY($3) AND tl.intent_in IS NULL AND tl.intent_out IS NULL
      WHERE m.intent_in = $1 AND m.entity_out IS NULL AND m.intent_out IS NULL GROUP BY 1, 2, 3 ORDER BY 4 LIMIT 3`, [intentId, top, PLACED])).map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle }));
  }
  // the lines every intent of an answer names its people with: who asked, and, when the key of a connection somebody else shared paid, whose key it is
  const peopleLines = (me, h, limited, m) => { const mark = limited ? m.mark(GRANT) : m.mark(AI_LINKS[0]), other = h && h.shared && h.shared.owner.id !== me.id ? h.shared.owner : null;
    return mark + me.handle + ' ' + (other ? ASKED_SHARED : ASKED) + (other ? '\n' + mark + other.handle + ' ' + PAID : ''); };
  const payerOf = (me, h) => (h && h.shared && h.shared.owner.id !== me.id ? h.shared.owner.id : me.id);

  // When each AI app last answered this member, from the answers on the ledger: app id → time. Kept a minute.
  const usedMemo = new Map();
  async function usedAt(me) {
    const had = usedMemo.get(me.id); if (had && Date.now() - had.at < 60000) return had.v;
    const all = await apps(), v = new Map();
    const rows = all.length ? await q(`WITH versions AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.links lv JOIN mench.entities x ON x.id = lv.entity_out AND ${BORN('x')} LIKE '%versions'
          JOIN mench.links lu ON lu.entity_in = x.id AND lu.type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($4) AND lv.type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL)
      SELECT (SELECT app FROM versions WHERE id = a.creator LIMIT 1) AS app, max(c.time) AS at FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in JOIN mench.chains c ON c.id = a.id
      WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM versions) GROUP BY 1`, [me.id, ASKS, INCLUDE, all.map(a => a.id)]) : [];
    for (const r of rows) if (r.app) v.set(N(r.app), r.at);
    if (usedMemo.size > 5000) usedMemo.clear();
    usedMemo.set(me.id, { at: Date.now(), v });
    return v;
  }
  // Which AI models have stopped answering this member (misses.js), kept half a minute and read anew once one answers or does not
  const stopMemo = new Map();
  function stoppedFor(me) {
    if (!me || !me.id) return Promise.resolve([]);
    const had = stopMemo.get(me.id); if (had && Date.now() - had.at < 30000) return had.v;
    const v = (async () => {
      const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!type) return [];
      const rows = (await q(`SELECT l.id, l.num AS app, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = $1 AND l.entity_in = $2 AND l.intent_in IS NULL AND c.time > now() - make_interval(days => $3) ORDER BY l.id DESC LIMIT 400`, [type, me.id, misses.DAYS]))
        .map(r => { const x = harness.stopRead(r.value); return { id: N(r.id), app: N(r.app), model: x.model, why: x.why, at: r.time }; });
      const from = misses.since(rows); if (!from) return [];
      const wrote = new Map((await q(`SELECT a.creator, max(a.id) AS id FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND k.intent_in > $3 GROUP BY 1`, [me.id, ASKS, from])).map(r => [N(r.creator), N(r.id)]));
      const came = (await writersOf([...wrote.keys()], await apps())).map(w => ({ app: w.app, model: w.was || w.model, id: wrote.get(w.id) }));
      return misses.stopped(rows, came, new Map((await connections(q, me)).map(c => [c.app, c.keyed])));
    })().catch(e => { log('[ai] what has stopped answering member ' + me.id + ' could not be read: ' + String(e && e.message).slice(0, 160)); return []; });
    if (stopMemo.size > 5000) stopMemo.clear();
    stopMemo.set(me.id, { at: Date.now(), v }); return v;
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
      // the connection as its member sees it: its entity, since when, when the app last answered them. Never its key
      out.connection = { handle: c.handle, name: c.name, cover: c.cover, since: c.since, used: used || undefined };      // when the app last answered them: their one connection to it
    } }
    const k = me.id + ':' + app.id, stop = out.connected ? misses.among(await stoppedFor(me), app.id, out.model) : null;
    if (stop && !last.has(k)) last.set(k, { ok: false, at: stop.at, error: Sx('SayDidNotAnswerTheLastTimesItWasAsked0z1m', "{} did not answer the last {} times it was asked", app.service.who, stop.times), told: stop.why, ...(['credit', 'busy', 'key'].includes(stop.why) ? { trouble: stop.why } : {}) });      // what this server has not seen itself, as the ledger has it (told: which kind of trouble, whose entity says what to do)
    const l = last.get(k); if (l) out.last = l;
    if (l && !l.ok && l.trouble && out.connected) again(me, app, out.model).catch(() => {});
    return out;
  }
  // A connection that was refused for its credit, its key or too many requests: while its member's pages ask how it is, it
  // is tried again, at most once in ten minutes, and the refusal is cleared the moment it answers. A key refusal is tried
  // with the key's list of models, which costs nothing. A credit or busy refusal needs a real question, since a list of
  // models arrives without credit: one short question on the member's own key, a few tokens, asked only while the refusal
  // stands. What comes back as another refusal replaces the words shown, so they always say what is wrong now.
  // (what it took is written down like any use of their key: at the app, since no intent asked. A model tried for the first time has no
  // price on the ledger yet, so it is counted at the dearest of its maker's until it has one)
  const tryIt = async (site, me, app, key, model) => { const s = skill.both('TryWhetherAModelAnswers', {}), got = await app.service.ask(key, model, s.system, [{ text: s.text }], { most: ALLOWS.small });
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
    if (r && !r.error && (r.models || String(r.text || '').trim())) { last.set(k, { ok: true, at: Date.now(), again: true });
      if (!r.used && misses.among(await stoppedFor(me), app.id, model || h.model)) await failedAt(home(), me, 0, app.id, model || h.model, 'trial');      // (one that took something is noted already: tryIt)
      log('[ai] @' + app.handle + ' answers member ' + me.id + ' again: its ' + l.trouble + ' refusal is cleared'); return; }
    if (r && r.error) { l.error = r.error; delete l.told; if (r.trouble) l.trouble = r.trouble; else delete l.trouble; }
  }
  async function stateOf(me, entityId) { const app = (await apps()).find(a => a.id === N(entityId)); return app ? state(me, app) : null; }
  const appFor = async name => { const h = String(name || '').replace(/^@/, '').toLowerCase(); const app = (await apps()).find(a => a.handle.toLowerCase() === h); if (!app) throw new Say(Sx('SayThatIsNotOneOfTheAIModels3n4r', "That is not one of the {AI models}")); return app; };

  async function write(work) {
    return together(pool, work);
  }
  const nameOk = v => String(v || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const coverOf = app => app.cover && !/^https?:/i.test(app.cover) ? app.cover : 'far fa-robot';
  const about = app => Sx('SayAKeyConnectedToMenchByItsMemberWhoNamedItThe4nuv', "A {} key connected to {Mench} by its {member}, who named it. Their {intents} that reference @{} are answered with it. Its key is {a private value}.", app.name, app.handle);
  // the model it answers with: the value of its link under its app, written again when it changes
  async function modelLink(run, site, by, appId, connId, model) {
    for (const r of await live(run, appId, connId)) await add(run, site, by, VOID, { voids: N(r.id) });
    await add(run, site, by, INCLUDE, { entity_in: appId, entity_out: connId, value: model });
  }
  // the entity of a connection, with its places: under Connections, its app and its site, and its key under @AIAPIKey
  async function makeConnection(run, site, by, a, app, name, key, model) {
    const handle = await freeHandle(run, name);
    const id = await add(run, site, by, ENTITY, { value: '@' + handle + '\n' + coverOf(app) + '\n' + name + '\n' + about(app) });
    await add(run, site, by, INCLUDE, { entity_in: a.pmsconnections, entity_out: id });
    await add(run, site, by, INCLUDE, { entity_in: app.id, entity_out: id, value: model });
    await add(run, site, by, INCLUDE, { entity_in: N(site.id), entity_out: id });      // under the site it was made on, as every connection is
    await add(run, site, by, INCLUDE, { entity_in: a.aiapikey, entity_out: id, value: key });
    return { id, handle };
  }

  // Connect: the member names a connection and gives its key; the key is tried with the service, and only when it is
  // accepted is the connection made, an entity of its own. body.conn: the handle of the member's connection to this app, to
  // give it a new key instead. One connection to each AI app: a second is refused until the first is removed.
  async function connect(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app);
    if (!app.service) throw new Say(Sx('SayCannotBeConnectedYet2t1g', "@{} cannot be connected yet", app.handle));
    const a = await at();
    if (!a.pmsconnections || !a.aiapikey) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This {app} is not ready on this {ledger} yet"));
    const typed = String(body.key || '').trim();
    if (typed.length < 12 || typed.length > 400 || /\s/.test(typed)) throw new Say(Sx('SayThatDoesNotLookLikeAnAPIKey0i93', "That does not look like an API key"));
    // a service of the member's own: its address is kept with its key, as one private value. A new key alone keeps the address it had
    const before = app.service.own ? (await connections(q, me)).find(x => x.app === app.id) : null, was = before && before.key.includes(' ') ? before.key.slice(0, before.key.indexOf(' ')) : '';
    const address = app.service.own ? outbound.endpoint(body.address) || (String(body.address || '').trim() ? null : outbound.endpoint(was)) : null;
    if (app.service.own && !address) throw new Say(Sx('SayGiveTheAddressOfYourServiceHttpsAndItsNameSu6qvd', "Give the address of your service: https and its name, such as https://api.example.com/v1. An address inside a private network is not asked"));
    const key = address ? address + ' ' + typed : typed;
    const had = (await connections(q, me)).find(x => x.app === app.id), conn = String(body.conn || '').replace(/^@/, '').toLowerCase();
    if (had && conn !== had.handle.toLowerCase()) throw new Say(Sx('SayYouHaveAConnectionToAlreadyGiveItANewKeyTher4to7', "You have {a connection} to @{} already, @{}: give it a new key there, or remove it first", app.handle, had.handle));
    if (!had && conn) throw new Say(Sx('SayThatConnectionIsNotThereAnyMore', "That {connection} is not there any more"));
    const name = nameOk(body.name);
    if (!had && name.length < 2) throw new Say(Sx('SayGiveTheConnectionANameSuchAsWork3fsb', "Give the {connection} a name, such as \"{} Work\"", app.name));
    if (!tries(me.id, HOUR.keys)) throw new Say(Sx('SayThatIsALotOfKeysInOneHourTryAgainALittleLate4lsj', "That is a lot of keys in one hour. Try again a little later"));
    const got = await app.service.models(key);
    if (got.error) throw new Say(got.error);
    if (!got.models.length) throw new Say(Sx('SayAcceptedTheKeyButOffersItNoModelThatAnswersI11c5', "{} accepted the key but offers it no {model} that answers in text", app.service.who));
    offers.set(me.id + ':' + app.id + ':' + key, { at: Date.now(), key, models: got.models });
    const top = (await versions(app)).find(v => has(got.models, v.model));                 // what the app alone answers with: its latest version this key can use
    const model = got.models.includes(String(body.model || '')) ? String(body.model) : app.service.open ? (had && got.models.includes(had.model) ? had.model : got.first) : top ? top.model : got.first;
    const firstEver = !had && !(await connections(q, me)).length;      // their first AI app: they are told what it can do by itself, none of which is on until they turn it on (apps/3895805.js)
    const made = await write(async run => {
      if (!had) return makeConnection(run, site, me.id, a, app, name, key, model);
      // a new key for the same connection: the old key's link is voided, nothing is edited
      for (const r of await live(run, a.aiapikey, had.id)) await add(run, site, me.id, VOID, { voids: N(r.id) });
      await add(run, site, me.id, INCLUDE, { entity_in: a.aiapikey, entity_out: had.id, value: key });
      if (model !== had.model) await modelLink(run, site, me.id, app.id, had.id, model);
      return { id: had.id, handle: had.handle };
    });
    last.delete(me.id + ':' + app.id); usedMemo.delete(me.id); stopMemo.delete(me.id);
    log('[ai] member ' + me.id + (had ? ' gave @' + made.handle + ' a new key' : ' connected @' + app.handle + ' as @' + made.handle + ' (entity ' + made.id + ')') + ' (' + model + ')');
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
    if (!got.models.includes(model)) throw new Say(Sx('SayDoesNotOfferThatModelToYourKey4r9y', "{} does not offer that {model} to your key", app.service.who));
    if (model !== h.model) await write(run => modelLink(run, site, me.id, app.id, h.conn, model));
    return { ok: true, app: app.handle, connected: true, connection: h.handle, model };
  }
  // Remove the connection: its places on the lists and its key are voided, as for every connection. The entity stays, with
  // what it was; the member's follow of the app is not touched.
  async function disconnect(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app), a = await at(), h = await held(q, me, app.id);
    if (!h) return { ok: true, app: app.handle, connected: false };
    await write(async run => { for (const from of [a.pmsconnections, app.id, a.aiapikey]) for (const r of await live(run, from, h.conn)) await add(run, site, me.id, VOID, { voids: N(r.id) }); });
    last.delete(me.id + ':' + app.id); usedMemo.delete(me.id); stopMemo.delete(me.id);
    log('[ai] member ' + me.id + ' removed their connection to @' + app.handle + ', @' + h.handle);
    return { ok: true, app: app.handle, connected: false, connection: h.handle };
  }


  // The same model, whoever serves it: its id without the maker's name in front or a route's ending, dots and dashes
  // read alike ("meta/muse-ember-1.1:free" and "muse-ember-1.1" are one model).
  const plainId = id => String(id).toLowerCase().replace(/^.*\//, '').replace(/:.*$/, '').replace(/[._]/g, '-');
  // Of these versions ([{ id, handle, model }]), the one that is this model
  const twinAmong = (list, model) => { const k = plainId(model); return (k && list.find(v => v.model && plainId(v.model) === k)) || null; };
  // For a service that is a route to other makers' models (`open`): the entity its maker's own app lists for this model
  async function twinOf(app, model) {
    if (!app || !app.service || !app.service.open) return null;
    const theirs = [];
    for (const a of (await apps()).filter(x => x.service && !x.service.open && x.id !== app.id)) theirs.push(...await listedOn(a));
    const t = twinAmong(theirs, model);
    return t ? { id: t.id, handle: t.handle, name: t.name } : null;
  }
  /* One model, several services: "The same model can be offered from different providers. In that case, we should have the
     single entity for the model ... and have the same model followed by different providers", and "Since OpenRouter offers
     many different models, you can make it follow those models that it offers ... If OpenRouter has a specific
     identification for that model, when you create the following link between OpenRouter and that model, you can store
     that unique data in the link message value (so that you can later use that as needed)."
     So a service that is a route to other makers' models follows each maker's model it answers with:
       Follow   entity_in = the model's entity, entity_out = the route (@OpenRouter), value = the id the route knows the model by
     ("meta/muse-ember-1.1:free"; where it knows it by more than one, each on a line of its own). Written by the route,
     once, the first time the model answers through it. The model's maker is the app whose list of versions holds it. */
  async function routeFollows(site, app, entityId, model) {
    const id = String(model || '').trim().slice(0, 200);
    if (!app || !app.service || !app.service.open || !entityId || !id) return 0;
    const idsOn = l => String(l.value || '').split('\n').map(x => x.trim()).filter(Boolean);
    const live = run => run(`SELECT id, value FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3 AND intent_in IS NULL AND intent_out IS NULL ORDER BY id DESC`, [FOLLOW, entityId, app.id]);
    if ((await live(q)).some(l => idsOn(l).includes(id))) return 0;                       // it follows the model under this id already
    return write(async run => {
      const had = await live(run);
      if (had.some(l => idsOn(l).includes(id))) return 0;
      const ids = [...new Set([...had.flatMap(idsOn), id])].slice(0, 12);
      for (const l of had.slice(1)) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, app.id, VOID, l.id]);      // one follow between the two, never several
      const [{ n }] = had.length ? [{ n: null }] : await run(`SELECT coalesce(max(num), 0) + 1 AS n FROM mench.links WHERE entity_in = $1 AND type = ANY($2::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [entityId, [FOLLOW, INCLUDE]]);
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [site.id, app.id, FOLLOW, entityId, app.id, n, ids.join('\n'), had.length ? had[0].id : null]);
      log('[ai] @' + app.handle + ' follows entity ' + entityId + ' as ' + ids.join(', '));
      return 1;
    });
  }
  // The routes that follow each of these models: a model's entity id → [{ handle, name, who, ids }], in the order they began to
  async function offeredBy(entityIds) {
    const routes = (await apps()).filter(a => a.service && a.service.open), out = new Map();
    if (!routes.length || !entityIds.length) return out;
    for (const l of await q(`SELECT entity_in, entity_out, value FROM mench.links WHERE type = $1 AND entity_in = ANY($2::bigint[]) AND entity_out = ANY($3::bigint[]) AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [FOLLOW, entityIds, routes.map(a => a.id)])) {
      const a = routes.find(x => x.id === N(l.entity_out)), list = out.get(N(l.entity_in)) || [];
      if (!list.some(x => x.handle === a.handle)) list.push({ handle: a.handle, name: a.name, who: a.service.who || a.name, ids: String(l.value || '').split('\n').map(x => x.trim()).filter(Boolean) });
      out.set(N(l.entity_in), list);
    }
    return out;
  }
  // The models a route made an entity for that their maker's own app lists too: two entities, one model. The route's own entity is
  // taken off the route's list, as `me`, and the route follows the maker's entity instead, under the id it knew the model by.
  // The entity taken off stays on the ledger with the answers it wrote; nothing lists it any more. Returns what was done.
  // A model wears the icon of its AI app. The app's own picture or icon where it has one; else that of the company the app
  // is placed under (an entity under one of the kinds @OrganizationTypes lists); else the robot every model had.
  const PLAIN = new Set(['', 'far fa-robot', 'far fa-circle', 'far fa-at', 'far fa-image', 'far fa-film']);      // what a model was given when nobody chose: the robot, a circle, the earlier platform's @, a picture, a film
  async function iconOf(app, run = q) {
    const own = String(app.cover || '').trim();
    if (own && !PLAIN.has(own)) return own;
    const [firm] = await run(`SELECT p.cover FROM mench.links l JOIN mench.entities p ON p.id = l.entity_in
      WHERE l.entity_out = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL AND coalesce(p.cover, '') <> ''
        AND EXISTS (SELECT 1 FROM mench.links k JOIN mench.links t ON t.entity_out = k.entity_in AND t.type = $2 AND t.intent_in IS NULL AND t.intent_out IS NULL JOIN mench.entities o ON o.id = t.entity_in
          WHERE k.entity_out = p.id AND k.type = $2 AND k.intent_in IS NULL AND k.intent_out IS NULL AND ${BORN('o')} = 'organizationtype')
      ORDER BY l.id LIMIT 1`, [app.id, INCLUDE]);
    const theirs = firm ? String(firm.cover || '').trim() : '';
    return theirs && !PLAIN.has(theirs) ? theirs : 'far fa-robot';
  }
  // The models already on the ledger, set right: every entity on an app's lists (its versions, its picture models, its video
  // models) whose icon is a plain one, or one its app wore before, is written again with the app's icon, as `me`. An icon
  // a person chose for one model is neither: it stays. So the icon follows its app when the app's changes, and nothing is
  // written when all is as it should be. A maker's lists are read before a route's, and an entity is written once.
  // -> [{ app, handle, from, to }]
  async function icons(site, me) {
    const all = await apps(), out = [], seen = new Set();
    for (const app of [...all.filter(a => !(a.service && a.service.open)), ...all.filter(a => a.service && a.service.open)]) {
      const to = await iconOf(app); if (PLAIN.has(to)) continue;                       // the app has no icon of its own to hand on
      const was = new Set((await q(`SELECT value FROM mench.chains WHERE type = $2 AND (id = $1 OR entity_in = $1) AND entity_out IS NULL AND intent_in IS NULL AND intent_out IS NULL`, [app.id, ENTITY]))
        .map(c => String(String(c.value || '').split('\n')[1] || '').trim()));          // every icon the app has worn
      const rows = await q(`SELECT DISTINCT u.id, u.handle FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out
          JOIN mench.links lu ON lu.entity_in = v.id AND lu.type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.entities u ON u.id = lu.entity_out
        WHERE lv.entity_in = $1 AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND (${BORN('v')} LIKE '%versions' OR ${BORN('v')} LIKE '%imagemodels' OR ${BORN('v')} LIKE '%videomodels') ORDER BY u.id`, [app.id, INCLUDE]);
      const todo = rows.filter(r => !seen.has(N(r.id)) && seen.add(N(r.id)));
      if (!todo.length) continue;
      const made = await write(async run => {
        const done = [];
        for (const r of todo) {
          const [u] = await run(`SELECT id, version, handle, name, cover, bio FROM mench.entities WHERE id = $1`, [r.id]); if (!u) continue;
          const from = String(u.cover || '').trim();
          if (from === to || !(PLAIN.has(from) || was.has(from))) continue;
          await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_voids => $5, p_value => $6)`, [site.id, me.id, ENTITY, u.id, u.version, '@' + u.handle + '\n' + to + '\n' + (u.name || '') + '\n' + (u.bio || '')]);
          done.push({ app: app.handle, handle: u.handle, from, to });
        }
        return done;
      });
      out.push(...made);
    }
    if (out.length) log('[ai] ' + out.length + ' models wear the icon of their AI app, written as member ' + me.id + ': ' + [...new Set(out.map(x => x.app))].map(a => '@' + a + ' ' + out.filter(x => x.app === a).length).join(', '));
    return out;
  }
  // The models among these entities: each listed under an AI app's list of versions (@ClaudeOpus55 under Claude's). An intent, a
  // loop among them, that references one is answered as that model (answers, below), so a loop says it asks it
  async function modelsAmong(ids) {
    const off = await retired.off(), want = [...new Set((ids || []).map(N).filter(Boolean).map(id => off.get(id) || id))];
    if (!want.length) return [];
    return q(`SELECT DISTINCT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links lu JOIN mench.entities u ON u.id = lu.entity_out JOIN mench.entities v ON v.id = lu.entity_in
      WHERE lu.type = $2 AND lu.entity_out = ANY($1::bigint[]) AND ${BORN('v')} LIKE '%versions' AND lu.intent_in IS NULL AND lu.intent_out IS NULL`, [want, INCLUDE]);
  }
  // What a draft brings with it: the intents it leads to, the conversation it replies in, and every photo and video the three of them show (`d`: sendpreview.js, refsOf)
  async function broughtBy(me, d) {
    const them = await readers.everyone({ by: me.id, limits: d.limits, work: d.work, about: d.entities }), tree = d.leads.length ? await treeOf(me, { id: 0, leads: d.leads }, them) : { text: '', files: [], ids: [], intents: 0, levels: 0 };
    const shown = d.entities.length ? await filesAmong(d.entities).catch(() => new Map()) : new Map(), files = [...[...shown.values()].slice(0, 12), ...tree.files];
    const over = d.replies.length ? await talk.read(me, d.replies[0], { from: true, them, also: d.replies.slice(1) }) : { intents: [], ids: [], depth: 0, passed: 0 };
    files.unshift(...over.intents.flatMap(n => n.files).filter(f => !files.some(x => x.handle === f.handle)));
    return { them, tree, over, files };
  }
  // What a model is called on the ledger: by this app's own list, or by its maker's where this app is a route to it
  const titleOf = async (app, model) => { const v = [...await listedOn(app).catch(() => []), ...await listedOn(app, 'image').catch(() => []), ...await listedOn(app, 'video').catch(() => [])].find(x => x.model === model) || await twinOf(app, model).catch(() => null); return (v && v.name) || model; };
  // The entity that stands for one exact model: found by its name in the app's list of versions, or by its handle, or
  // written under that list the first time that model answers (the list itself is written under the app when the
  // ledger has none).
  // `key`: the member's key, for a service that lists its models' names and prices itself (@OpenRouter): a version is then
  // written under the name its service gives it, with its model id on the link that lists it and its prices under
  // @InputPrice, @OutputPrice, @CachedInputPrice and @CacheWritePrice, read from that list, which costs no tokens.
  async function modelEntity(site, app, model, key = '') {
    if (GENERIC(model)) { const top = (await versions(app))[0]; return top ? { id: top.id, handle: top.handle } : { id: N(app.id), handle: app.handle }; }      // a shortcut is never written as a model: Mench's own first version stands for it
    const tidy = model.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(''), named = [app.handle, app.name.replace(/[^A-Za-z0-9]/g, '')].some(n => n && tidy.toLowerCase().startsWith(n.toLowerCase())),
      handle = ((named ? '' : app.handle) + tidy).slice(0, 55);      // "claude-opus-4" is @ClaudeOpus4; a model whose name does not say whose it is gets the app's handle in front
    // the app's list of versions: the entity under the app that was born with a handle ending in "Versions", whatever it is called now
    const listHandle = app.handle + 'Versions';
    const [found] = await q(`SELECT v.id FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out WHERE lv.entity_in = $1 AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lv.id LIMIT 1`, [app.id, INCLUDE]);
    const listId = found ? N(found.id) : 0;
    // One model, one entity: a model its maker lists is that entity, by whatever service it was reached. Asked through a
    // route (@OpenRouter's "meta/muse-ember-1.1:free"), it answers as @MuseEmber11, and no second entity is written for
    // it.
    const twin = await twinOf(app, model);
    if (twin) { await routeFollows(site, app, twin.id, model).catch(e => log('[ai] @' + app.handle + ' could not follow @' + twin.handle + ': ' + e.message)); return twin; }      // and the route follows it, under its own id for it
    return write(async run => {
      const [known] = await run(`SELECT u.id, u.handle FROM mench.entities u JOIN mench.links l ON l.entity_out = u.id AND l.type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL
        JOIN mench.entities v ON v.id = l.entity_in WHERE l.entity_in = $1 AND lower(coalesce(nullif(l.value, ''), u.name)) = lower($2) ORDER BY u.id LIMIT 1`, [listId, model, INCLUDE]);
      if (known) return { id: N(known.id), handle: known.handle };
      const [have] = await run(`SELECT id, handle FROM mench.entities WHERE lower(handle) = lower($1)`, [handle]);
      if (have) return { id: N(have.id), handle: have.handle };
      let [list] = listId ? [{ id: listId }] : [];
      if (!list) {
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, app.id, ENTITY, '@' + listHandle + '\nfar fa-at\n' + Sx('SayVersions6smw', "{} {Versions}", app.name) + '\n' + Sx('SayEachModelOfThatHasAnsweredOnMenchAsAnEntityO1fbc', "Each {model} of {} that has answered on {Mench}, as {an entity} of its own.", app.name)]);
        await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [site.id, app.id, INCLUDE, app.id, id]);
        list = { id };
      }
      let listed = null;
      if (key && app.service && app.service.listing) { try { listed = await app.service.listing(key, model); } catch (e) { listed = null; } }
      const name = (listed && listed.name) || model.slice(0, 120);
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, app.id, ENTITY, '@' + handle + '\n' + (app.cover || 'far fa-robot') + '\n' + name + '\n' + Sx('SayTheModelOfItAnswersIntentsThatReferenceOrThi1qde', "The {model} {} of {}. It answers {intents} that reference @{} or this {entity}, with the key of the {member} who asks.", model.slice(0, 120), app.name, app.handle)]);
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6)`, [site.id, app.id, INCLUDE, list.id, id, listed && listed.name ? model : null]);
      let priced = 0;
      if (listed) {
        const f = await fields();
        for (const [to, v] of [[f.inPrice, listed.input], [f.outPrice, listed.output], [f.cachedPrice, listed.cached], [f.writePrice, listed.wrote]]) {
          if (!to || v === null || v === undefined || (listed.input === null || listed.output === null)) continue;      // a model with no price for its tokens is left unpriced
          await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6)`, [site.id, app.id, INCLUDE, to.id, id, amount(v)]); priced++;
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
     model the app's lists on the ledger do not hold yet is written as an entity of its own under the list it belongs on (its
     versions, or its picture or video models), by the member, so it can be referenced at once.
       new          newer than the newest model the ledger already lists for that app: by when the service says it came out,
                    or, where it says nothing of that (Google), by the number in its name, from the half step below the
                    newest up. A dated snapshot of a model, a "-latest" name and a preview of a model also offered plainly
                    are left out. More than twelve at once for one list is taken for a fault, and none of them is written
       asked first  a new model that would answer intents is asked one short question with the member's key before it is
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
  // `also`: the ids the ledger says a model goes by besides the one it is listed under (@OtherModelIDs): model id → the other. An id is read as the line it belongs to
  const canon = (id, also) => (also && also.get(snapOf(id).replace(/-(preview|exp|experimental)$/, ''))) || String(id);
  const genOf = (id, also) => { const m = /(\d+(?:\.\d+)?)/.exec(canon(id, also).replace(/^[a-z]+-/i, '')); return m ? N(m[1]) : 0; };
  // a model's version as numbers ("gpt-6.2-astra" 6.2, "claude-opus-5-5" 5.5), its line as its name without them ("gpt-#-astra")
  const verOf = (id, also) => (snapOf(canon(id, also)).match(/\d+/g) || []).map(Number);
  const cmpVer = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  const lineOf = (id, also) => snapOf(canon(id, also)).replace(/\d+(?:[._-]\d+)*/g, '#');
  const isSmall = id => means('small', String(id).replace(/nano-banana/i, 'banana'));      // Nano Banana is a name, not a size
  const succeeds = (id, first, also) => !!first && lineOf(id, also) === lineOf(first, also) && cmpVer(verOf(id, also), verOf(first, also)) > 0 && !isSmall(id);
  // The order of a list of versions with new ones placed in it (each { model }): the first keeps its place unless a new one
  // succeeds it; any other goes below the first, before the first version with a lower number, a small one after its equals
  function arrange(rows, made, also) {
    const out = rows.slice(), fresh = made.slice().sort((a, b) => cmpVer(verOf(b.model, also), verOf(a.model, also)) || (isSmall(a.model) - isSmall(b.model)) || (N(b.created) - N(a.created)));
    for (const x of fresh) {
      if (!out.length || succeeds(x.model, out[0].model, also)) { out.unshift(x); continue; }
      let at = out.length;
      for (let i = 1; i < out.length; i++) { const d = cmpVer(verOf(x.model, also), verOf(out[i].model, also)); if (d > 0 || (d === 0 && !isSmall(x.model))) { at = i; break; } }
      out.splice(at, 0, x);
    }
    return out;
  }
  // (a line that goes by another name today, as "gemini-#-flash-image" is Nano Banana now, brings a new one only above those of it the ledger lists)
  function newOnes(offered, listed, also = new Map()) {
    const passed = id => { const old = [...also.keys()].filter(k => lineOf(k) === lineOf(id)); return old.length > 0 && !old.every(k => cmpVer(verOf(id), verOf(k)) > 0); };
    const known = new Set(listed.flatMap(m => [String(m).toLowerCase(), snapOf(m), canon(m, also).toLowerCase()])), plain = new Set(offered.map(m => String(m.id).toLowerCase()));
    const onLedger = m => known.has(String(m.id).toLowerCase()) || known.has(snapOf(m.id));
    const fresh = offered.filter(m => {
      const id = String(m.id).toLowerCase(), base = snapOf(id), preview = id.replace(/-(preview|exp|experimental)(-.*)?$/, '');
      if (onLedger(m) || GENERIC(id) || passed(id)) return false;                        // a shortcut, not a model; or one of a line its maker went on from
      if (base !== id && plain.has(base)) return false;                                 // a snapshot of a model offered under its own name
      if (preview !== id && (plain.has(preview) || known.has(preview))) return false;   // a preview of one offered or listed plainly
      return true;
    });
    if (offered.some(m => m.created > 0)) {
      const newest = Math.max(0, ...offered.filter(onLedger).map(m => m.created || 0));
      return fresh.filter(m => m.created > 0 && (newest ? m.created > newest : Date.now() / 1000 - m.created < 30 * 86400));
    }
    const top = Math.max(0, ...listed.map(m => genOf(m, also)));
    return top ? fresh.filter(m => genOf(m.id, also) >= top - 0.5) : [];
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
  // the list an app keeps its versions, picture models or video models on: the entity under it born with that ending
  async function listOf(app, kind) {
    const [l] = await q(`SELECT v.id, v.handle FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out WHERE lv.entity_in = $1 AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE $3 ORDER BY lv.id LIMIT 1`,
      [app.id, INCLUDE, kind === 'chat' ? '%versions' : kind === 'image' ? '%imagemodels' : '%videomodels']);
    return l ? { id: N(l.id), handle: l.handle } : null;
  }
  // Written under the ledger's writer lock, as the member: a list of versions (or of picture or video models) in its new order.
  // fresh: new models ({ id, created, name }), each written as an entity under it; again: handles of versions on it to place once
  // more as a new one is placed; and a version whose model does not write (see SPOKEN) is taken off a list of versions.
  // { made: [{ handle, name, model, kind, place, list, first, lead }], gone: [{ handle, model }], moved: [{ handle, model, place }] }
  async function settle(site, me, app, kind, list, { fresh = [], again = [] } = {}) {
    const also = await retired.also(await listedOn(app, kind));
    const routeApps = kind === 'chat' && fresh.length ? (await apps()).filter(a => a.service && a.service.open && a.id !== app.id).map(a => a.id) : [];      // the services that are routes to other makers' models
    const routePrices = routeApps.length ? (f => [f.inPrice, f.outPrice, f.cachedPrice, f.writePrice].filter(Boolean).map(x => N(x.id)))(await fields()) : [];
    return write(async run => {
      const rows = (await run(`SELECT l.id, l.entity_out, l.num, l.value, u.handle, u.name FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [list.id, INCLUDE]))
        .map(r => ({ ...r, model: String(r.value || r.name || '') }));
      const mute = kind === 'chat' && app.service && typeof app.service.mute === 'function' ? app.service.mute : () => false;
      const gone = rows.filter(r => r.model && mute(r.model)), stay = rows.filter(r => !gone.includes(r));
      const twice = new Set(again.map(h => String(h).toLowerCase())), moved = stay.filter(r => twice.has(String(r.handle).toLowerCase())), kept = stay.filter(r => !moved.includes(r));
      const held = new Set(rows.flatMap(r => [r.model.toLowerCase(), snapOf(r.model)]));
      const todo = fresh.filter(m => !held.has(String(m.id).toLowerCase()) && !held.has(snapOf(m.id)));      // looked at again under the lock: another run may have written it meanwhile
      const maker = (app.service && app.service.who) || app.name, made = [], dup = [], icon = await iconOf(app, run);      // a model wears the icon of its app
      // One model, one entity. A model that is on this list already under another id but the same name is not written
      // again. One that a route made an entity for the first time it answered there (@OpenRouter) is not written again
      // either: that entity is taken up as this maker's version, with its id, its handle and its intents, listed here
      // under the maker's own model id, and taken off the route's list.
      const routes = kind === 'chat' && routeApps.length ? (await run(`SELECT u.id, u.handle, u.name, u.version, lu.id AS link, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out
          JOIN mench.links lu ON lu.entity_in = v.id AND lu.type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.entities u ON u.id = lu.entity_out
        WHERE lv.entity_in = ANY($1::bigint[]) AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lu.id`, [routeApps, INCLUDE])).map(r => ({ ...r, id: N(r.id) })) : [];
      for (const m of todo) {
        const name = nameOf(m), base = (name.replace(/[^A-Za-z0-9]/g, '') || 'Model').slice(0, 50);
        const named = rows.concat(made).find(r => String(r.name || '').trim().toLowerCase() === name.toLowerCase());
        if (named) { dup.push({ model: String(m.id), handle: named.handle, why: 'name' }); continue; }
        const twin = twinAmong(routes.filter(r => !made.some(x => x.id === r.id) && !rows.some(x => N(x.entity_out) === r.id)), m.id);
        if (twin) {
          const cover = icon, bio = Sx('SayMadeByReferenceInAnIntentAndThisVersionAnswe3f97', "{}, made by {} ({}). Reference @{} in {an intent} and this {version} answers it, with your own key for @{}.", name, maker, m.id, twin.handle, app.handle);
          await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_voids => $5, p_value => $6)`, [site.id, me.id, ENTITY, twin.id, twin.version, '@' + twin.handle + '\n' + cover + '\n' + name + '\n' + bio]);
          await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, twin.link]);
          // the prices the route listed were the route's own (nothing, for a free one): the maker's version is priced as any new model is
          if (routePrices.length) for (const l of await run(`SELECT id FROM mench.links WHERE entity_in = ANY($1::bigint[]) AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL`, [routePrices, twin.id, INCLUDE]))
            await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]);
          made.push({ id: twin.id, handle: twin.handle, name, model: String(m.id), created: m.created || 0, was: String(twin.model) });
          dup.push({ model: String(m.id), handle: twin.handle, why: 'route', was: String(twin.model) });
          continue;
        }
        let handle = base;
        for (let i = 2; (await run(`SELECT 1 FROM mench.entities WHERE lower(handle) = lower($1)`, [handle])).length; i++) handle = base + (i === 2 ? 'Model' : i - 1);
        const cover = !PLAIN.has(icon) ? icon : kind === 'chat' ? 'far fa-robot' : kind === 'image' ? 'far fa-image' : 'far fa-film';
        const bio = kind === 'chat' ? Sx('SayMadeByReferenceInAnIntentAndThisVersionAnswe3f97', "{}, made by {} ({}). Reference @{} in {an intent} and this {version} answers it, with your own key for @{}.", name, maker, m.id, handle, app.handle)
          : kind === 'image' ? Sx('SayMadeByItMakesThePicturesInTheAnswersOfWithYo8cu3', "{}, made by {} ({}). It makes the pictures in the answers of @{}, with your own key.", name, maker, m.id, app.handle) : Sx('SayMadeByItMakesTheVideoInTheAnswersOfWithYourO2xn7', "{}, made by {} ({}). It makes the video in the answers of @{}, with your own key.", name, maker, m.id, app.handle);
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, ENTITY, '@' + handle + '\n' + cover + '\n' + name + '\n' + bio]);
        made.push({ id: N(id), handle, name, model: String(m.id), created: m.created || 0 });
      }
      if (!made.length && !gone.length && !moved.length) return { made: [], gone: [], moved: [], twice: dup };
      for (const r of gone) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, r.id]);
      const order = arrange(kept, [...moved, ...made], also);      // a picture or video model is placed as a version is: the next one of the model that is first takes its place
      for (const [i, x] of order.entries()) {
        const place = i + 1;
        x.place = place;
        if (x.entity_out === undefined) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, INCLUDE, list.id, x.id, place, x.model]);
        else if (N(x.num) !== place) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [site.id, me.id, INCLUDE, list.id, x.entity_out, place, x.value, x.id]);      // moved a place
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
  // For each AI app: { app, name, who, added: [{ handle, name, model, kind, place, list, first }], ended: [{ handle, name, model, day }], offered, note }.
  // ended: the models its maker shuts down, each with its last day (apps/3895802.retired.js): the day the maker's list says, or today for one the
  // list has no more and the maker, asked for it by its id, does not know. Written on the ledger where an administrator's loop looks.
  // note: why it was not asked, or what went wrong
  async function discover(site, me) {
    const out = []; out.made = new Map();
    for (const app of (await apps()).filter(a => a.service && typeof a.service.catalog === 'function')) {
      const row = { app: app.handle, name: app.name, who: app.service.who || '', added: [], failed: [], gone: [], twice: [], ended: [], offered: 0, note: '' };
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
        const rows = await listedOn(app, kind), listed = rows.map(v => v.model);
        if (me.admin && !app.service.open) row.ended.push(...await retired.ends(site, me, rows, { offered, days: cat.days, still: id => has(offered.map(m => String(m.id)), id), gone: async id => !!app.service.gone && app.service.gone(h.key, id).catch(() => false) }));
        let fresh = newOnes(offered, listed, await retired.also(rows));
        if (fresh.length > 12) { row.note = (row.note ? row.note + '; ' : '') + fresh.length + ' ' + Sx('SayModelsItOffersAreNotListedTooManyAtOnceToBeN9787', "{} {models} it offers are not listed, too many at once to be new: none was added", kind); continue; }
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
      + (out.some(r => r.ended.length) ? '; shut down by their makers: ' + out.flatMap(r => r.ended).map(e => e.model + ' (@' + e.handle + ', ' + e.day + ')').join(', ') : '') + (failed.length ? '; did not answer: ' + failed.join(', ') : '') + (gone.length ? '; taken off a list: ' + gone.map(g => g.model + ' (@' + g.handle + ')').join(', ') : '')
      + (twice.length ? '; an entity already, so not written again: ' + twice.map(t => t.model + ' (@' + t.handle + (t.why === 'route' ? ', until now ' + t.was + ' on a route' : ', the same name') + ')').join(', ') : '') + '; asked ' + out.filter(r => !r.note || r.offered).map(r => '@' + r.app + ' ' + r.offered).join(', ') + (out.some(r => r.note) ? '; ' + out.filter(r => r.note).map(r => '@' + r.app + ': ' + r.note).join('; ') : ''));
    return out;
  }




  // How the ledger writes each kind of link, read from its own type tree: the mark ("+#"), the name, the line about it.
  async function marks() {
    const t = await pub.types(q), of = id => t.byId.get(id) || null;
    return { of, mark: id => { const x = of(id); return x && x.sign ? (x.prefix || '') + x.sign : ''; } };
  }

  // What the intent shows, made into what this AI can take: photos as bytes (made smaller where they are too large, and
  // where ffmpeg is here), or by their address; a video as it is for a service that watches video, and otherwise as
  // frames of it. Whatever cannot be shown is said in words, so the AI knows it is there.
  // A file is read once for every model that is shown it at the same moment, and made smaller once: an intent asked of every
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

  // The answer's words, made safe to publish: a reference stays a reference only when it names an entity or an intent that is
  // there, that the answer may point to, with a kind of link it may write. Anything else is kept as words: a zero-width
  // space after the @ or # stops it being read as a reference, so it neither links to anyone nor makes a new intent.
  async function protocol(text, ok, budget) {
    const TOKEN = /(^|[^A-Za-z0-9_​])([-+!?:;.,|=_~^*]?)([@#])([A-Za-z0-9]{1,60})/g;
    const found = [...String(text).matchAll(TOKEN)];
    const handles = [...new Set(found.filter(m => m[3] === '@').map(m => m[4].toLowerCase()))], tags = [...new Set(found.filter(m => m[3] === '#').map(m => m[4].toLowerCase()))];
    const entities = new Map((handles.length ? await q(`SELECT id, handle FROM mench.entities WHERE lower(handle) = ANY($1)`, [handles]) : []).map(r => [r.handle.toLowerCase(), r]));
    const intents = new Map((tags.length ? await q(`SELECT p.id, p.hashtag, (${OPEN.replace('$L', '$2')}) AS open FROM mench.intents p WHERE lower(p.hashtag) = ANY($1)`, [tags, LIMITS]) : []).map(r => [r.hashtag.toLowerCase(), r]));
    return String(text).replace(TOKEN, (all, lead, prefix, sign, name) => {
      const mark = prefix + sign, low = name.toLowerCase(), hit = sign === '@' ? entities.get(low) : intents.get(low);
      // the reply to the intent it answers is the lead's alone, written by this code: an idea that replies to it too would be a
      // second answer in its replies (#LearnMenchPlatform)
      const again = sign === '#' && hit && ok.answered && N(hit.id) === ok.answered && mark === ok.reply;
      const fine = !/^\d+$/.test(name) && hit && !again && ok.marks.has(mark) && (sign === '@' ? !ok.settings.has(N(hit.id)) : (hit.open || ok.intents.has(N(hit.id)))) && budget.left-- > 0;
      return fine ? lead + mark + (sign === '@' ? hit.handle : hit.hashtag) : lead + prefix + sign + '​' + name;
    });
  }

  // An intent was published. If it references AI apps its author is connected to, or one exact model of such an app (the
  // entity that stands for it, under the app's "Versions"), each is asked, and each answer is published in the Mench
  // protocol (see the top of this file). Nothing is awaited by the reader: the answers arrive when they are written.
  // Returns at once the handles that will answer.
  // The limits an answer must keep: every restriction on the intent that asked, written as the intent writes it. Null when one
  // of them cannot be written again, and then nothing is answered.
  async function keepOf(intentId, m) {
    const limits = await q(`SELECT l.type, l.value, u.handle, b.hashtag FROM mench.links l LEFT JOIN mench.entities u ON u.id = l.entity_in LEFT JOIN mench.intents b ON b.id = l.intent_out
      WHERE l.intent_in = $1 AND l.type = ANY($2) ORDER BY l.id`, [intentId, LIMITS]);
    const keep = limits.map(l => { const mark = m.mark(N(l.type)), name = l.handle || l.hashtag; return mark && name && mark.endsWith(l.handle ? '@' : '#') ? mark + name + (l.value ? ' ' + String(l.value).replace(/\s+/g, ' ').slice(0, 400) : '') : null; });
    if (keep.includes(null) || (keep.length && !m.mark(GRANT))) return null;
    const stop = keep.length ? await spaces.stops(q, intentId) : ''; if (stop) keep.push(stop);      // a task of a space answered: the answer goes no further than the task
    return keep;
  }
  // The intent as it stands when an answer to it is written, which can be minutes after it was asked. Its limits: one limited
  // meanwhile was answered in the open, since they were read before the model was asked. And its hashtag: a reply to a name
  // nobody has any more makes a new, empty intent of that name, so an intent removed or renamed while a model was answering came
  // back as one. An intent that is gone is answered to whoever asked alone: they paid for it, and it is counted. So is one that was
  // given other readers meanwhile, where the model was told an intent one of them may not read (`told`; `past`: a batch says so itself).
  async function standsNow(p, me, m, { told = {}, past = false } = {}) {
    const [row] = await q(`SELECT hashtag FROM mench.intents WHERE id = $1`, [p.id]), alone = [m.mark(ID.INCLUDES_ANY) + me.handle], keep = row ? await keepOf(p.id, m) : alone;
    return { hashtag: row ? row.hashtag : '', keep: keep === null || past || (row && !(await allMay(p, told))) ? alone : keep };
  }
  /* May everybody who reads the answer to this intent read each of these: `asked`, what its writer put into the question themselves (the
     conversation it goes on, the intents it leads to), and `beside`, what is told besides (their context, pins, an agent's notebook), which
     whoever's key pays (`pays`) reads with the answer too? */
  async function allMay(p, { asked = [], beside = [], pays = 0 }) {
    for (const [ids, also] of [[asked, []], [beside, [pays].filter(Boolean)]]) { const want = [...new Set(ids.map(N))].filter(Boolean); if (want.length && (await readers.tells(await readers.everyone({ id: p.id, also }), want)).size < want.length) return false; }
    return true;
  }
  // a loop as it is named today, for the same reason: '' once it is gone
  const loopNow = async me => (me.viaLoop && me.loopTag ? ((await q(`SELECT hashtag FROM mench.intents WHERE lower(hashtag) = lower($1)`, [me.loopTag]))[0] || {}).hashtag || '' : '');
  // A key shared with a space answers only while two budgets hold: its owner's own (everything their keys pay for) and
  // the space's (everything billed to it), each read from that entity's @AIHarness profile. '' when it may answer, else what to say.
  async function sharedStop(h, f) {
    if (!h || !h.shared) return '';
    const { owner, space } = h.shared;
    const bo = await budgetOf(owner, f, await harnessOf(owner)), bw = await budgetOf(space, f, await harnessOf(space), false, [BILLED]);
    if (bw.state === 'spent') return harness.sharedSpentSays(space.name, bw);
    if (bo.state === 'spent') return harness.sharedOwnerSays(space.name);
    return '';
  }

  /* ---------- a team: @AITeam ----------
     An intent that references @AITeam and leads to other intents is worked on by a team. Each intent it leads to is a part,
     answered in a reply by the model the rules choose for that part (apps/5705432.js, by the member's own choice of routing and
     their budget for one answer): a light part goes to a low cost model, a heavy one to a strong one. Then the intent
     itself is answered with every part's answer in view: by the AI app the intent names beside @AITeam, or the model the
     rules choose. Nothing is asked of a model to split the work or to choose who does what: the parts are the intents the
     member's intent leads to, and the choosing is the router's. Every answer says what it took and that it is a team's,
     on its own intent, so the whole run is read back from the ledger like any other. */
  // the parts of an intent: the intents it leads to that everybody who reads the answer may read, in its order (to: the intent the answer goes to, where a reply set a workflow off)
  async function teamParts(me, p, to = p) {
    const rows = await q(`SELECT b.id, b.hashtag, b.body, b.creator FROM mench.links l JOIN mench.intents b ON b.id = l.intent_out
      WHERE l.intent_in = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL ORDER BY ${ledgerOrder.LEADS('l')} LIMIT 60`, [p.id, NEXT]), may = await readers.tells(await readers.everyone({ id: to.id }), [p.id, ...rows.map(r => r.id)]);
    if (to !== p && !may.has(N(p.id))) return [];
    const out = [];
    for (const r of rows.filter(x => may.has(N(x.id))).slice(0, ALLOWS.parts)) { const body = await openBody({ id: r.id, body: r.body, creator: r.creator }, me); if (body !== null && body !== undefined) out.push({ id: N(r.id), hashtag: r.hashtag, body: String(body), creator: N(r.creator) }); }
    return out;
  }
  async function teamRun(site, me, p, { m, keep, set, f, parts, leads, teamApp, spaces = [], shared = null, code = false, may = turnOf(me) }) {
    const g = await guardOf(me, spaces), began = Date.now(), total = parts.length, box = () => (code ? { code: true } : {});
    // what one intent weighs and is taken to cost, as wake works it out for the intent that was published
    const shapeFor = async (intent, kept) => {
      const tree = await treeOf(me, intent, await readers.everyone({ id: intent.id })), names = await pub.lookup(q, [intent.body], []), files = [...(await filesOf(intent.id)).slice(0, 12), ...tree.files];
      const text = pub.named(String(intent.body || ''), names).trim(), told = await toldFor(me, intent, text, g, { also: tree.ids });
      const s = shapeOf(me, text, { tree, files, thread: 0, through: false, extra: Math.min(told.chars, 60000), asks: await askedBy(p.id, intent.id) });
      if (code) s.need.code = true;
      return { tree, s };
    };
    const pick = async (intent, kept, skip) => { const { tree, s } = await shapeFor(intent, kept), mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(intent.hashtag)) : null;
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
      const [a] = await q(`SELECT a.id, a.hashtag, a.body, a.creator, u.handle, u.name FROM mench.links l JOIN mench.intents a ON a.id = l.intent_in JOIN mench.entities u ON u.id = a.creator JOIN mench.chains c ON c.id = a.id
        WHERE l.intent_out = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND c.time >= $5
          AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = a.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($4)) ORDER BY a.id + 0 DESC LIMIT 1`, [part.id, REPLY, me.id, ASKS, new Date(began - 2000)]);
      if (!a) continue;
      const names = await pub.lookup(q, [a.body, part.body], []), words = pub.named(String(a.body || ''), names).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();      // its words, without the lines that reference
      done.push({ n: i + 1, part, id: N(a.id), hashtag: a.hashtag, by: a.handle, name: a.name || a.handle, words: words.slice(0, 3500), title: (pub.named(String(part.body || ''), names).split('\n').find(l => l.trim()) || '').slice(0, 140) });
    }
    if (!done.length) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: harness.teamNoneSays(total) }); log('[ai] the team for #' + p.hashtag + ' answered none of its ' + total + ' parts, for member ' + me.id); return; }
    const said = skill('DrawATeamsAnswersTogether', { parts: done.map(d => ({ n: d.n, part: d.part.hashtag, title: d.title, by: d.by, answer: d.hashtag, words: d.words })), missing: total - done.length, total });
    const team = harness.teamLeadSays(done.length, total, [...new Set(done.map(d => d.name))].join(', ')), view = { teamSaid: said, teamIds: done.map(d => d.id), team };
    // 3. the intent itself: by the apps it names beside @AITeam, or the model the rules choose for it
    if (leads.length) { for (const r of leads) { if (!may() || await sharedStop(r.h, f)) continue; await answer(site, me, p, r.app, r.h, { m, keep, via: { ...view, fallback: set.fallback && leads.length === 1, policy: set.policy, ...box(r.app) } }).catch(e => log('[ai] the lead of the team for #' + p.hashtag + ' did not answer: ' + String(e && e.message || e).slice(0, 160))); } }
    else {
      const { tree, s, r } = await pick(p, keep, new Set());
      if (!r || !r.pick) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: r && r.capped ? harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '') : harness.noneSays(teamApp.handle), ...(r && r.capped ? { guard: true } : {}) }); return; }
      const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]];
      if (may() && !(await sharedStop(r.pick.h, f))) await answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { ...view, auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label), fallback: set.fallback, policy: r.policy, ...box(r.pick.the) } });
    }
    log('[ai] the team for #' + p.hashtag + ' answered ' + done.length + ' of ' + total + ' parts and the intent itself, for member ' + me.id);
  }

  /* ---------- a workflow: @AIWorkflow ----------
     An intent that references @AIWorkflow and leads to other intents is a workflow: the intents it leads to are its steps.
     A run does them in order. Each step is answered in a reply to the intent that set the run off (the workflow itself,
     or a reply its writer wrote to it: on the site, or through the API, which is how something outside Mench calls
     it), with the answers of the steps before it in view. A step is answered by the AI app the workflow names beside
     @AIWorkflow, or the model the rules choose for that step. It ends at the first step that is not answered.
     What sets one off: publishing it; its @Loops schedule, as any loop; and every reply of its writer to it. Nothing
     is asked of a model to decide what a run does: the steps are intents, their order is the ledger's. A step that names a
     connection of its member reads through it, and proposes changes for approval, only in a run a person started
     signed in on the site: never in one a loop, an agent or an API key set off (as for every answer).
     Each run is a link of the hidden type @WorkflowRun at the workflow: the member at the intent, its number the minute
     it began, its value what set it off and how far it came. */
  // the workflow an intent replies to, when both are this member's: { id, hashtag, body, creator } or null
  async function flowAbove(me, intentId, flowId) {
    const [w] = await q(`SELECT o.id, o.hashtag, o.body, o.creator FROM mench.links l JOIN mench.intents o ON o.id = l.intent_out
      WHERE l.intent_in = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND o.creator = $3
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = o.id AND k.entity_in = $4 AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '') ORDER BY l.id LIMIT 1`, [intentId, REPLY, me.id, flowId]);
    if (!w) return null;
    const body = await openBody({ id: w.id, body: w.body, creator: w.creator }, me);
    return body === null || body === undefined ? null : { id: N(w.id), hashtag: w.hashtag, body: String(body), creator: N(w.creator) };
  }
  // the AI apps an intent names that this member can ask, each with the model that answers for them: [{ app, h }]
  async function leadsOf(me, intentId, shared) {
    const all = await apps(), refs = new Set((await q(`SELECT DISTINCT entity_in FROM mench.links WHERE intent_in = $1 AND entity_in IS NOT NULL AND entity_out IS NULL AND intent_out IS NULL`, [intentId])).map(r => N(r.entity_in))), out = [];
    for (const a of all) { if (!a.service || !refs.has(a.id)) continue; const h = (shared && shared.get(a.id)) || await held(q, me, a.id); if (h) out.push({ app: a, h: { key: h.key, model: await latest(me, a, h), conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) } }); }
    return out;
  }
  const flowing = new Set();                                 // the runs under way: one intent sets off one run at a time
  // whether an intent references @CodeSandbox (a workflow that does: every run of it may run code, whatever set it off)
  const namesBox = async intentId => { const id = (await idsOf(q, [harness.BORN.sandbox]))[harness.BORN.sandbox]; return !!id && (await q(`SELECT 1 FROM mench.links WHERE intent_in = $1 AND entity_in = $2 AND entity_out IS NULL AND intent_out IS NULL LIMIT 1`, [intentId, id])).length > 0; };
  async function flowRun(site, me, w, input, { m, set, f, steps, flowApp, spaces = [], shared = null, code = false, may = turnOf(me) }) {
    const key = me.id + ':' + input.id; if (flowing.has(key)) return; flowing.add(key);
    const box = () => (code ? { code: true } : {});
    const minute = Math.floor(Date.now() / 60000), total = steps.length, own = input.id === w.id, done = [];
    let why = '';
    try {
      const g = await guardOf(me, spaces), keep = await keepOf(input.id, m), leads = await leadsOf(me, w.id, shared);
      if (keep === null) { why = Sx('SayThisIntentCarriesALimitAnAnswerCouldNotKeepS4i4m', "This {intent} carries a limit an answer could not keep, so nothing was asked"); return; }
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
          const told = await toldFor(me, input, pub.named(String(input.body || ''), await pub.lookup(q, [input.body], [])).trim(), g), s = shapeOf(me, words + '\n' + String(input.body || ''), { tree: null, files: [], thread: 1, through: false, extra: Math.min(told.chars, 60000) + also.length, asks: await askedBy(w.id, step.id) });
          const mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(step.hashtag)) : null;
          if (code) s.need.code = true;
          const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
          if (!r || !r.pick) { if (r && r.capped) await failedAt(site, me, input.id, flowApp.id, '', harness.BORN.answerCap); why = harness.flowStopSays(i + 1); break; }
          app = r.pick.the; h = r.pick.h; policy = r.policy; auto = harness.autoSays(r, s.w, r.pick.name, 0, (await titles([POLICY[r.policy]]))[POLICY[r.policy]]);
        }
        if (await sharedStop(h, f)) { await failedAt(site, me, input.id, app.id, h.model, harness.BORN.spent); why = harness.flowStopSays(i + 1); break; }
        await answer(site, me, input, app, h, { m, keep, via: { teamSaid: also, teamIds: done.map(d => d.id), flow: harness.flowStepSays(i + 1, total, title, '#' + w.hashtag), actIntent: step, ...(auto ? { auto } : {}), fallback: set.fallback, policy, ...box(app) } })
          .catch(e => log('[ai] step ' + (i + 1) + ' of the workflow #' + w.hashtag + ' was not answered: ' + String(e && e.message || e).slice(0, 160)));
        // what it came to: the newest answer an AI wrote to the intent that set the run off, for this member, since this step began
        const [a] = await q(`SELECT a.id, a.hashtag, a.body, u.handle FROM mench.links l JOIN mench.intents a ON a.id = l.intent_in JOIN mench.entities u ON u.id = a.creator JOIN mench.chains c ON c.id = a.id
          WHERE l.intent_out = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND c.time >= $5
            AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = a.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($4)) ORDER BY a.id + 0 DESC LIMIT 1`, [input.id, REPLY, me.id, ASKS, new Date(began - 2000)]);
        if (!a) { why = harness.flowStopSays(i + 1); break; }
        const an = await pub.lookup(q, [a.body], []), text = pub.named(String(a.body || ''), an).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
        done.push({ n: i + 1, step, id: N(a.id), hashtag: a.hashtag, by: a.handle, title, words: text.slice(0, 3500) });
      }
    } catch (e) { why = why || Sx('SayItCouldNotBeRun0nh6', "it could not be run"); log('[ai] the workflow #' + w.hashtag + ' failed for member ' + me.id + ': ' + String(e && e.message || e).slice(0, 200)); }
    finally {
      flowing.delete(key);
      const type = (await idsOf(q, [harness.BORN.flowRun]).catch(() => ({})))[harness.BORN.flowRun], says = harness.flowRunSays('#' + input.hashtag, own, done.length, total, why);
      if (type) await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_intent_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, type, me.id, w.id, minute, says]).catch(e => log('[ai] a run of the workflow #' + w.hashtag + ' was not noted: ' + String(e && e.message).slice(0, 120)));
      last.set(me.id + ':' + flowApp.id, done.length === total ? { ok: true, at: Date.now(), intent: input.hashtag } : { ok: false, at: Date.now(), error: says });
      log('[ai] the workflow #' + w.hashtag + ' ran for member ' + me.id + (own ? '' : ', set off by #' + input.hashtag) + ': ' + done.length + ' of ' + total + ' steps answered');
    }
  }
  // A workflow as its page says it: how many steps, and for its writer its latest runs: { steps, runs: [{ at, says }] } or null when the intent is none
  async function flowOf(me, intentId) {
    const B = harness.BORN, at = await idsOf(q, [B.flow, B.flowRun]); if (!at[B.flow]) return null;
    const [is] = await q(`SELECT p.creator, (SELECT count(*)::int FROM mench.links n WHERE n.intent_in = p.id AND n.type = ${NEXT} AND n.entity_in IS NULL AND n.entity_out IS NULL) AS steps FROM mench.intents p WHERE p.id = $1
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = p.id AND k.entity_in = $2 AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '')`, [intentId, at[B.flow]]);
    if (!is || !is.steps) return null;
    const mine = !!me && N(is.creator) === me.id;
    const runs = mine && at[B.flowRun] ? (await q(`SELECT l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = $1 AND l.intent_out = $2 AND l.entity_in = $3 ORDER BY l.id DESC LIMIT 5`, [at[B.flowRun], intentId, me.id])).map(r => ({ at: r.time, says: String(r.value || '') })) : [];
    return { steps: Math.min(N(is.steps), ALLOWS.parts), mine, runs };
  }

  // A2A agents (apps/5707369.a2aout.js): an intent that names an agent its writer connected is sent to that agent, and what the
  // agent answers is an intent like any answer. No AI app is asked for it, and no token is spent.
  const agentsOut = pms ? require('./apps/5707369.a2aout')({ q, pool, pub, pms, idsOf, log, write: work => write(work), add: (...a) => add(...a), protocol: (...a) => protocol(...a), keepOf: (...a) => keepOf(...a), standsNow: (...a) => standsNow(...a), marks: () => marks(),
    guardOf: (...a) => guardOf(...a), spacesFor: (...a) => spacesFor(...a), failedAt: (...a) => failedAt(...a), mayAsk: me => asked(me.id, HOUR.answers), openBody }) : null;
  /* ---------- a ranking: @AIRanking ----------
     "Because all these different models are trying to rank the same eight products, one of them would first go and
     create these eight products on the Mench chain as entities... What we don't want to happen is that they each go and,
     at the same time, create different entities for the same vacuum."
     An intent that references @AIRanking is answered in order (rank.js says what each intent holds). That reference is the one
     thing that asks for a ranking. "This arbitrary assignment of logic is frowned upon within the Mench protocol because
     everything needs to be defined by either a Mench entity or an intent ... every time that special entity is referenced, the
     entity can expect the results to be ranked in a certain way."
       1. one model goes first and lists the things. Each becomes an entity, made once, or is found again;
       2. every model asked ranks those same entities, at once: its answer ends with a line for each, the entity and its place;
       3. the model that went first answers the intent itself with every order in view, the places by average under it.
     Who goes first: the AI app or the model the intent names itself, first in its own order; else the app its writer
     chose as @AIOrchestrator in their @AIHarness profile, when it is one of those asked; else the best scored of the
     models asked. None of it is decided by a model, and each intent of the run says what it took, like any answer.
     Where the model that goes first finds no set of things in the intent, what it wrote is its own answer, and the rest
     answer the intent as any intent is answered: nothing was spent to find out. */
  /* What an answer names, each as the entity it is (things.js): { list: [{ handle, name, says }], in its order, about(name): the same of the one an idea
     speaks of }. A name that is no entity keeps its words: somebody, or what an intent only some may read asks about (`make`). `own`: are its own lines
     written? If not, only what its ideas speak of is looked for */
  async function namesOf(site, me, by, plan, { asked, make, never, own }) {
    const same = things ? require('./things').same : n => n, told = own ? plan.entities : [], abouts = [...new Set(plan.ideas.map(x => x.about).filter(Boolean))], all = [...told, ...abouts.map(name => ({ name, find: true }))]; if (!all.length) return { list: [], about: () => [] };
    const shut = new Set([...never, ...await noNames()]), got = things ? await write(run => things.settle(run, site, { by: by.id, me, names: all, asked, make, never: shut, fine })).catch(e => { log('[ai] what an answer names was not looked up: ' + String(e && e.message || e).slice(0, 160)); return []; }) : [];
    const line = (x, i) => ({ handle: got[i] ? got[i].handle : '', name: x.name, says: x.says || '' }), list = told.map(line);
    return { list: list.filter((x, i) => !x.handle || list.findIndex(y => y.handle === x.handle) === i), about: name => { if (!name) return []; const i = all.findIndex((x, i) => got[i] && same(x.name) === same(name)); return [{ handle: i < 0 ? '' : got[i].handle, name, says: '' }]; } };
  }
  // The things an intent references already: the entities it names that stand under @RankedThings or are of a kind (@EntityKinds), in its own order.
  // Its writer chose them before publishing (readDraft, draftThings), or wrote their handles. Two or more are the set a
  // ranking of that intent is of: every one of them and no other, so nothing is listed anew and nothing is made.
  async function thingsIn(p) {
    const list = (await idsOf(q, [harness.BORN.things]))[harness.BORN.things];
    if (!list) return [];
    return (await q(`SELECT u.id, u.handle, u.name, min(l.num) AS at FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in
      WHERE l.intent_in = $1 AND l.entity_out IS NULL AND l.intent_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links t WHERE t.entity_in = ANY($2::bigint[]) AND t.entity_out = u.id AND t.type = ANY($3) AND t.intent_in IS NULL AND t.intent_out IS NULL)
      GROUP BY u.id, u.handle, u.name ORDER BY 4 NULLS LAST, u.id LIMIT ${ranking.MOST.things * 2}`, [p.id, [list, ...(things ? (await things.kinds()).filter(k => !k.hand).map(k => k.id) : [])], PLACED])).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle }));
  }
  // What an AI model's words do not reference by a name: what changes what the site does with an intent, and the entities that say who is asked (@AllAIAgents, @AIRanking and the like). `fine`: the AI models themselves, which they may
  const noNames = async () => new Set([...await settings(), ...(await apps()).filter(a => !a.service).map(a => a.id)]);
  const fine = async ids => { const all = await apps(), own = new Set(all.filter(a => a.service).map(a => a.id)); return new Set([...ids.filter(id => own.has(N(id))), ...(await writersOf(ids, all)).map(w => w.id)]); };
  // The things of a list, each as an entity: found again, or made (things.js), written by the model that listed it. Somebody the intent
  // references itself may be ranked too. Under the ledger's writer lock, so two lists written at the same moment never make the same thing twice.
  async function thingsMade(site, me, by, p, list) {
    const at = await idsOf(q, [harness.BORN.things]), under = at[harness.BORN.things];
    if (!under || !things) return null;
    // (`p` is null for an intent still being written, read before it is published: nothing is referenced by an intent yet)
    const never = new Set([...await noNames(), N(me.id)]), names = list.map(t => ({ name: t.name, handle: t.handle, is: t.about }));
    return write(async run => {
      const got = await things.settle(run, site, { by: by.id, me, names, asked: p ? [N(p.id)] : [], never, fine, people: 'named', under }), out = [];
      if (got.full) throw new Say(Sx('SayThatIsALotOfNewThingsToRankInOneHourTryAgain2d7n', "That is a lot of new things to rank in one hour. Try again a little later"));
      got.forEach((u, i) => { if (u && !out.some(x => x.id === u.id)) out.push({ ...u, facts: list[i].facts }); });
      const made = out.filter(x => x.made).length; return { things: out, made, found: out.length - made };
    });
  }
  // The table of a ranking, read from the ledger (rank.js). For an intent: the list among its replies (the newest reply that
  // references @RankedThings), the things it lists (the entities it references between @RankedThings and @AIRanking, each
  // with the rest of its line), and every later reply that gives two or more of those things a place: a column each,
  // the newest of each writer, a person's as much as a model's. Only the replies this reader may open. Null where the
  // intent has no list.
  // the two entities a ranking is read by, found by the handles they were born with
  async function rankIds() {
    const at = await idsOf(q, [harness.BORN.things, harness.BORN.rank]);
    return at[harness.BORN.things] && at[harness.BORN.rank] ? { things: at[harness.BORN.things], rank: at[harness.BORN.rank] } : null;
  }
  async function rankingOf(me, intentId) {
    const ids = await rankIds();
    if (!ids) return null;
    const mine = me ? me.id : 0;
    const [has] = await q(`SELECT 1 AS n FROM mench.links l JOIN mench.links k ON k.intent_in = l.intent_in AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL
      WHERE l.intent_out = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL LIMIT 1`, [intentId, REPLY, ids.things]);
    if (!has) return null;
    const replies = await q(`SELECT a.id, a.hashtag, a.creator, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.intents a ON a.id = l.intent_in JOIN mench.entities u ON u.id = a.creator
      WHERE l.intent_out = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL
        AND ((${OPEN.replace('$L', '$3').replace(/p\.id/g, 'a.id')}) OR a.creator = $4 OR ${GRANTED('a', '$4')})
      ORDER BY a.id`, [intentId, REPLY, LIMITS, mine]);
    if (!replies.length) return null;
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id);
    const refs = await q(`SELECT l.intent_in, l.entity_in, l.value FROM mench.links l WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.type = ANY($2) ORDER BY l.intent_in, ${ledgerOrder.LEADS('l')}`, [replies.map(r => r.id), kinds]);
    const of = id => refs.filter(r => N(r.intent_in) === N(id)), lists = replies.filter(r => of(r.id).some(x => N(x.entity_in) === ids.things));
    const L = lists[lists.length - 1];
    if (!L) return null;
    const lr = of(L.id), from = lr.findIndex(x => N(x.entity_in) === ids.things), to = lr.findIndex((x, i) => i > from && N(x.entity_in) === ids.rank);
    if (to <= from) return null;                             // a list is closed by @AIRanking: without it, where the things end cannot be told
    const facts = new Map();
    for (const x of lr.slice(from + 1, to)) if (!facts.has(N(x.entity_in))) facts.set(N(x.entity_in), String(x.value || ''));
    if (facts.size < 2) return null;
    const entities = new Map((await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...facts.keys()]])).map(u => [N(u.id), u]));
    const things = [...facts.keys()].filter(id => entities.has(id)).map(id => { const u = entities.get(id); return { id, handle: u.handle, name: u.name || u.handle, cover: u.cover, facts: facts.get(id) }; });
    const who = r => ({ id: N(r.id), hashtag: r.hashtag, by: N(r.creator), handle: r.handle, name: r.name || r.handle, cover: r.cover });
    const cols = new Map();
    let sum = null;
    for (const r of replies) {
      if (N(r.id) <= N(L.id)) continue;
      const ranks = new Map(), mine$ = of(r.id);
      for (const x of mine$) { const n = ranking.placeOf(x.value); if (n !== null && facts.has(N(x.entity_in))) ranks.set(N(x.entity_in), n); }      // the last line an intent gives a thing is its place
      if (ranks.size > 1) { cols.delete(N(r.creator)); cols.set(N(r.creator), { ...who(r), ranks }); }
      else if (N(r.creator) === N(L.creator) && mine$.some(x => N(x.entity_in) === ids.rank) && mine$.filter(x => facts.has(N(x.entity_in))).length > 1) sum = who(r);
    }
    const columns = [...cols.values()].sort((a, b) => a.id - b.id);
    return { intent: N(intentId), list: who(L), sum, columns, things: ranking.tableOf(things, columns) };
  }
  // The same, as a page is given it. An intent that is part of a ranking (the list, an order, the sum-up) shows the table of
  // the intent it answers, and says which intent that is.
  async function rankingFor(me, intentId) {
    let t = await rankingOf(me, intentId), of = '';
    if (!t) {
      const ids = await rankIds();
      if (!ids) return null;
      const [up] = await q(`SELECT o.id, o.hashtag FROM mench.links l JOIN mench.intents o ON o.id = l.intent_out WHERE l.intent_in = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = $1 AND k.entity_in = ANY($3::bigint[]) AND k.entity_out IS NULL AND k.intent_out IS NULL) ORDER BY l.id LIMIT 1`, [intentId, REPLY, [ids.things, ids.rank]]);
      t = up ? await rankingOf(me, up.id) : null;
      if (!t || ![t.list.id, ...(t.sum ? [t.sum.id] : []), ...t.columns.map(c => c.id)].includes(N(intentId))) return null;
      of = up.hashtag;
    }
    const one = c => ({ hashtag: c.hashtag, handle: c.handle, name: c.name, cover: c.cover, ...(c.id === N(intentId) ? { here: true } : {}) });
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
    // whether one of those asked may be: the intent's turn in the hour (one for the whole ranking), and a shared key's own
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
    // 1. the list: one model reads the intent and names the things, each an entity. Where the one that goes first does not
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
    if (!things) {      // nothing to rank, and what it wrote is its own answer; or nobody answered. The rest answer the intent as any intent is answered
      await Promise.all(up.filter(r => r !== first).map(async r => { if (await may(r)) await ask(r, {}); }));
      log('[ai] #' + p.hashtag + ' was asked as a ranking and ' + (list ? 'holds no set of things to rank' : 'none of the models asked listed its things') + ': answered as any intent, for member ' + me.id);
      return;
    }
    // 2. every model asked ranks the same things, at once
    const said = skill.both('RankTheSameThings', { list: list.hashtag, things: things.map(thing).join('\n') }).text;
    await Promise.all(up.map(async r => { if (await may(r)) await ask(r, { rank: { step: 'rank', things, list: list.hashtag }, teamSaid: said, teamIds: [N(list.id)] }); }));
    // 3. the sum-up: the model that listed answers the intent itself, with every order in view. With one order or none there is nothing to sum up
    const t = await rankingOf(me, p.id).catch(() => null);
    if (!t || t.columns.length < 2) { log('[ai] the ranking of #' + p.hashtag + ' has ' + (t ? t.columns.length : 0) + ' orders: nothing to sum up, for member ' + me.id); return; }
    const bodies = new Map((await q(`SELECT id, body FROM mench.intents WHERE id = ANY($1::bigint[])`, [t.columns.map(c => c.id)])).map(r => [N(r.id), String(r.body || '')]));
    const names = await pub.lookup(q, [...bodies.values()], []);
    const wordsOf = id => pub.named(bodies.get(id) || '', names).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2500);      // its words, without the lines that reference
    const sums = skill.both('SumUpEveryRanking', { orders: t.columns.length, count: t.things.length, list: list.hashtag,
      things: t.things.map(x => ({ place: x.place, handle: x.handle, name: x.name, facts: x.facts, mean: x.mean === null ? '' : ranking.meanSays(x.mean), ranks: t.columns.map((c, i) => x.ranks[i] === null ? '' : c.name + ' ' + x.ranks[i]).filter(Boolean).join(', ') })),
      said: t.columns.map(c => ({ by: c.name, intent: c.hashtag, words: wordsOf(c.id) })) }).text;
    if (await may(first)) await ask(first, { rank: { step: 'sum', table: t, list: list.hashtag }, teamSaid: sums, teamIds: [N(list.id), ...t.columns.map(c => c.id)] }, null);
    log('[ai] the ranking of #' + p.hashtag + ': ' + things.length + ' things listed in #' + list.hashtag + ', ' + t.columns.length + ' of ' + ready.length + ' models gave an order, for member ' + me.id);
  }

  async function wake(site, me, intent, opts = {}) {      // opts.sure: its writer has seen what it costs to ask so many, and said yes
    const out = await wakeApps(site, me, intent, opts.sure ? { sure: true } : {});
    if (!agentsOut || out.stopped || out.waits) return out;               // an intent one of its writer's own rules kept from every AI goes to no agent either
    let more = null; try { more = await agentsOut.wake(site, me, intent); } catch (e) { log('[a2a] the agents #' + (intent && intent.hashtag) + ' names were not asked: ' + String(e && e.message || e).slice(0, 200)); }
    if (!more || (!more.length && !more.held.length && !more.stopped)) return out;
    const all = [...new Set([...out, ...more])]; all.batched = out.batched || [];
    if (more.stopped) all.stopped = more.stopped;
    const unasked = [...(out.held || []), ...more.held];    // an AI a reply could not ask (wakeApps), an agent an intent names that was not sent it
    if (unasked.length) all.held = unasked;
    return all;
  }
  async function wakeApps(site, me, intent, opts = {}) {      // opts.again: [{ app, model }], the answers a restart cut off (askAgain), or with `hand` the ones that did not come, asked once more by their member (askOnceMore): only they are asked
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), all = await apps();
    // An edited intent asks only what the edit added: `intent.added`, the entities and intents it did not reference before
    // (publish.js). A new intent has no `added` and asks everything it references, as before.
    const only = intent && intent.added ? { entities: (intent.added.entities || []).map(N), intents: (intent.added.intents || []).map(N) } : null;
    const every = (await q(`SELECT DISTINCT entity_in FROM mench.links WHERE intent_in = $1 AND entity_in IS NOT NULL AND type = ANY($2) AND entity_out IS NULL`, [intent.id, kinds])).map(r => N(r.entity_in)), refs = every.filter(id => !only || only.entities.includes(id));
    if (refs.length && await tellsAI(every)) return [];              // a skill names an agent, a command or a model because it is about it: it asks nobody
    // A reply to an intent an AI wrote is asked of that AI as if it were referenced: the version that wrote it, or the app. As
    // with any reference, only when the member who replies has that AI connected with their own key. `replied`: the writers
    // the intent does not reference itself, so that every one of them that is an AI's entity is asked (replies.js).
    const replied = [];
    for (const r of await q(`SELECT DISTINCT o.creator FROM mench.links l JOIN mench.intents o ON o.id = l.intent_out WHERE l.intent_in = $1 AND l.type = ANY($2) AND l.entity_in IS NULL AND l.entity_out IS NULL AND ($3::bigint[] IS NULL OR l.intent_out = ANY($3::bigint[]))`, [intent.id, ASKING, only ? only.intents : null]))
      if (!refs.includes(N(r.creator))) { refs.push(N(r.creator)); replied.push(N(r.creator)); }
    // @AIFollowUps (harness.js): where the member chose so, or the reply says so itself, it asks only what it references, as any
    // intent does. Their choices are read only where a reply is in play. (An answer asked again after a restart is the question it
    // was.)
    let followUps = true;
    if (replied.length && !opts.again) { const c = await harnessOf(me, intent.id).catch(() => null), version = every.includes(N((await idsOf(q, ['AIEdit'])).aiedit));      // (a new version of the intent it answers, offered to its writer, is no question)
      if (version || (c && !c.followUps)) { followUps = false; for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; } }
    // what they say to a job that is under way, or waits, is told to its next step, and asks nobody by itself (job.js)
    const toJob = replied.length > 0 && !opts.again && await job.hears(me, intent.id).catch(() => false); if (toJob) { for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; }
    // @AIWorkflow: a reply its writer writes to a workflow of theirs sets off a run on that reply (flowRun); an edit, only where it made the intent that reply
    const flowApp = all.find(a => a.flow), above0 = flowApp && (!only || only.intents.length) ? await flowAbove(me, intent.id, flowApp.id) : null, above = above0 && (!only || only.intents.includes(N(above0.id))) ? above0 : null;
    if (!refs.length && !above) return Object.assign([], toJob ? { toJob } : {});
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.intents p WHERE p.id = $1`, [intent.id]);
    if (!p || N(p.creator) !== me.id) return [];
    p.body = await openBody(p, me);                                                  // a limited intent (a message, say) is read only by those it is for
    if (p.body === null) return [];
    // which models: an app referenced by its own entity answers with the model the member chose; a model referenced by the
    // entity that stands for it answers as that model; @AllAIAgents asks every app the member has connected
    const named = await asNow(await q(`SELECT u.id, coalesce(nullif(lu.value, ''), u.name) AS name, lv.entity_in AS app FROM mench.links lu JOIN mench.entities u ON u.id = lu.entity_out JOIN mench.entities v ON v.id = lu.entity_in
      JOIN mench.links lv ON lv.entity_out = v.id AND lv.type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE lu.type = $3 AND lu.entity_out = ANY($1) AND lv.entity_in = ANY($2) AND ${BORN('v')} LIKE '%versions' AND lu.intent_in IS NULL AND lu.intent_out IS NULL`, [refs, all.map(a => a.id), INCLUDE]), all);
    const want = new Map();                                  // app id → the models asked of it: LATEST, EACH, or a model id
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
    // @DefaultAI (apps/3895805.js): the member's default answers, as if the intent had referenced it by its own name: the AI
    // app (with the model it answers with today) or the one version they chose
    { const dfltApp = all.find(a => a.dflt && refs.includes(a.id));
      if (dfltApp) { const d = await features.defaultOf(me).catch(() => null);
        if (d) { add(d.app.id, d.model || LATEST); last.set(me.id + ':' + dfltApp.id, { ok: true, at: Date.now(), intent: p.hashtag }); }
        else last.set(me.id + ':' + dfltApp.id, { ok: false, at: Date.now(), error: Sx('SayYouHaveNoDefaultAIModelYetConnectAnAIModelWi36jw', "You have no default {AI model} yet: connect {an AI model} with your own key and it becomes your default") }); } }
    // Model Arena (apps/7694832.js): an intent that references @AIReview or @AIConsensus asks the AI apps beside it to review or to
    // sum up. The version whose answer it replies to is not asked for that (it would review itself) unless its app is
    // referenced; with no AI app beside the command, the member's Default AI is asked
    if (all.some(a => (a.asks === 'review' || a.asks === 'consensus') && refs.includes(a.id))) {
      for (const v of named) if (replied.includes(N(v.id))) { const set = want.get(N(v.app)); if (set) { set.delete(String(v.name)); if (!set.size) want.delete(N(v.app)); } }
      replied.length = 0;
      if (!want.size) { const d = await features.defaultOf(me).catch(() => null); if (d) add(d.app.id, d.model || LATEST); }
    }
    // Custom Agents (apps/7694826.js): an intent that references an agent of its writer's, or replies to an answer written as one, is
    // answered by the agent's model, as the agent: told what it is for, the context that names it, and its notebook
    let agentAsked = null, agentNamed = false;
    { const ag0 = await agents.asked(me, intent.id, refs, await wholesOf([intent.id])).catch(e => { log('[ai] the agents of member ' + me.id + ' could not be read: ' + String(e && e.message).slice(0, 160)); return null; });
      const ag = ag0 && (followUps || refs.includes(ag0.id)) ? ag0 : null;      // (a reply to an agent's answer is a follow-up too)
      agentNamed = !!ag;
      if (ag) { const d = await agentDoer(me, ag).catch(() => null);
        // a reply to an answer written as the agent is the agent's to answer: the version that wrote that answer is not asked beside it
        if (!refs.includes(ag.id) || replied.length) { for (const v of named) if (replied.includes(N(v.id))) { const set = want.get(N(v.app)); if (set) { set.delete(String(v.name)); if (!set.size) want.delete(N(v.app)); } } replied.length = 0; }
        if (d) { add(d.app.id, d.model || LATEST); agentAsked = { agent: ag, app: d.app.id, model: d.model || '' }; last.set(me.id + ':' + ag.id, { ok: true, at: Date.now(), intent: p.hashtag }); }
        else last.set(me.id + ':' + ag.id, { ok: false, at: Date.now(), error: Sx('SayHasNoModelToAnswerWithConnectAnAIModelWithYo8qdr', "@{} has no {model} to answer with: connect {an AI model} with your own key first", ag.handle) }); } }
    // A command with no AI beside it: the writer's Default AI answers, as if the intent had named it. By everything the intent
    // references and answers: one that names or answers an AI, or an agent, is theirs, and a command an edit adds to such an
    // intent asks nobody a second time
    if (!want.size && !agentNamed && !above && commands.alone(all, every) && refs.some(id => all.some(a => a.command && a.id === id))) {
      const others = [...every, ...replied].filter(id => !all.some(a => a.id === id));
      const theirs = (await writersOf(others, all)).length > 0 || (agentsOut ? (await agentsOut.agentsAmong(me, others).catch(() => [])).length > 0 : false) || (!!only && !!(await agents.asked(me, intent.id, every, await wholesOf([intent.id])).catch(() => null)));
      const d = theirs ? null : await features.defaultOf(me).catch(() => null); if (d) add(d.app.id, d.model || LATEST); }
    // Shared keys: an intent that names a space of its writer's is answered with the connections shared with that
    // space, for the apps they cover; with the writer's own for the rest
    const spaces = await spacesFor(me, p.id); if (agentAsked) for (const t of agentAsked.agent.spaces || []) if (!spaces.some(w => w.id === t.id)) spaces.push(t);      // (an agent others share: the spaces it is shared with are named with it)
    const shared = await sharedFor(me, spaces), heldX = async appId => shared.get(N(appId)) || held(q, me, appId);
    if (me.viaKey || me.viaLoop) for (const [k, c] of shared) if (c.shared.owner.id !== me.id) shared.delete(k);      // somebody else's key answers what a person wrote signed in on the site: never a loop, an agent or an API key of theirs
    // The writers of the intents this one replies to (replies.js). A version its app lists today is asked already, as
    // `named` has it; its model is kept here so that where the member's key can no longer use it the app still answers.
    // A version its app lists no more is answered by its app, and so is a model that only makes pictures or video: the app reads
    // the reply first, with what was made in front of it, and makes another only where the reply asks for one (else "Thanks"
    // under a video makes a new video). And where the member has not connected that AI's app, they are told so as the intent is
    // published (`held`), never left with nothing.
    const unasked = [], again = new Map(), answered = new Set();
    {
      // (should the ledger not be read here, the reply is asked as it was before this: whoever `named` has is asked)
      const wrote = replied.length ? replying.plans(replied, await writersOf(replied, all).catch(e => { log('[ai] who wrote the intents #' + p.hashtag + ' replies to could not be read: ' + String(e && e.message || e).slice(0, 160)); return []; })) : [];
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
      for (const { w, app } of missed) if (!reached.has(w.id) && !unasked.some(x => x.handle === w.handle)) unasked.push({ handle: w.handle, why: Sx('SayConnectWithYourOwnKeyAndItAnswersYourReply9kzz', "connect {} with your own key and it answers your {reply}", app.name) });
    }
    const out0 = list => { if (unasked.length) list.held = unasked; return list; };      // what is handed back says who could not be asked, whoever else was
    // @AllPhotoAgents and @AllVideoAgents: every connected app that makes pictures (or video) makes one from the intent
    const makers = [];
    for (const kind of ['image', 'video']) {
      const agent = all.find(a => a.makes === kind && refs.includes(a.id)); if (!agent) continue;
      let any = false;
      for (const a of all) if (a.service && (kind === 'video' ? a.service.films : a.service.draws)) { const h = await heldX(a.id); if (h) { makers.push({ app: a, h, kind, agent }); any = true; } }
      last.set(me.id + ':' + agent.id, any ? { ok: true, at: Date.now(), intent: p.hashtag } : { ok: false, at: Date.now(), error: kind === 'video' ? Sx('SayNoneOfTheAIModelsYouHaveConnectedMakesVideo7h51', "None of the {AI models} you have connected makes video") : Sx('SayNoneOfTheAIModelsYouHaveConnectedMakesPictur5r8e', "None of the {AI models} you have connected makes pictures") });
    }
    const ready = [];
    for (const [appId, asks] of want) {
      const app = all.find(a => a.id === appId), h = app && app.service ? await heldX(appId) : null;
      if (!h) continue;
      const can = await offered(me, app, h.key), list = new Set();
      for (const m of asks) {
        if (m === LATEST) list.add(await latest(me, app, h));
        else if (m === EACH) { const vs = (await versions(app)).map(v => v.model).filter(x => !can || has(can, x)); (vs.length ? vs : [await latest(me, app, h)]).forEach(x => list.add(x)); }
        else if (can && !has(can, m) && again.has(appId) && again.get(appId).has(m)) list.add(await latest(me, app, h));      // the version that wrote the intent replied to is no longer the key's to use: its app answers the reply
        else if (can && !has(can, m)) last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: Sx('SayYourKeyCannotUseSoItWasNotAsked6895', "Your {} key cannot use {}, so it was not asked", app.service.who, m) });
        else list.add(m);
      }
      // an app referenced by its own entity may be stood in for by another when it cannot answer (@AIFallback), and so may the
      // version a reply is to, so that a conversation goes on; an exact version an intent names, and everyone asked at once, may not
      for (const model of list) ready.push({ app, h: { key: h.key, model, conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) }, direct: list.size === 1 && ((refs.includes(app.id) && asks.has(LATEST)) || answered.has(app.id)) });
    }
    // @AITeam: the intents this one leads to are its parts (teamRun). In an intent that leads nowhere it is one model, chosen as @Auto chooses.
    const boxApp = all.find(a => a.sandbox && refs.includes(a.id));      // @CodeSandbox: the answer may run code in its maker's own sandbox
    const teamApp = all.find(a => a.team && refs.includes(a.id)), parts = teamApp ? await teamParts(me, p) : [];
    // @Auto: one model answers, chosen by fixed rules (apps/5705432.js). The sandbox referenced alone, with no AI app, team, workflow
    // or picture beside it, is the same: one model that can run code, chosen as @Auto chooses.
    const auto = all.find(a => a.auto && refs.includes(a.id)) || (teamApp && !parts.length && !ready.length ? teamApp : undefined)
      || (boxApp && !ready.length && !makers.length && !teamApp && !(flowApp && (refs.includes(flowApp.id) || above)) ? boxApp : undefined);
    if (ready.length > 1 || (auto && ready.length)) for (const r of ready) r.direct = false;      // apps asked together are each asked for their own answer: none of them is stood in for
    if (!ready.length && !makers.length && !auto && !(teamApp && parts.length) && !(flowApp && (refs.includes(flowApp.id) || above))) return out0([]);
    // the limits the answer must keep: every restriction on the intent that asked, written as the intent writes it
    const m = await marks(), keep = await keepOf(p.id, m);
    if (keep === null) {     // a limit this code cannot write again is not dropped: nothing is answered rather than more than the intent allows
      for (const r of [...ready, ...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: Sx('SayThisIntentCarriesALimitAnAnswerCouldNotKeepS4i4m', "This {intent} carries a limit an answer could not keep, so nothing was asked") });
      return [];
    }
    // Guardrails (guard.js): an intent that holds a word its writer never sends is sent to no AI. Said at once to whoever
    // published it (the page shows `stopped`), noted at the intent, and nothing is spent. The intents it answers and leads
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
       use. What is decided here is handed to the answer, which says it on its own intent. */
    const set = await harnessOf(me, p.id), f = await fields(), b = await budgetOf(me, f, set);      // (what the intent says of a setting itself holds over their own)
    // What the member chose for every intent of theirs (harness.js)
    if (!opts.again) {
      // a value a command of the intent cannot be read by ("@MaxCost ten cents"): nobody is asked, rather than asked without it
      { const unread = (await askedBy(p.id)).unread; if (unread.length) { for (const u of unread) unasked.push({ handle: u.handle, why: commands.unreadSays(u) });
        log('[ai] nothing was asked for #' + p.hashtag + ': the value of @' + unread[0].handle + ' could not be read'); return out0([]); } }
      // @WhatMayAskMyAI and @AIQuietHours: an intent written by a loop, through a key or by an agent asks nothing where its member
      // chose so, or inside the hours they keep quiet. Said on each app it names, and noted at the intent like any rule of theirs.
      const no = harness.mayAsk(set, me);
      if (no) {
        const field = (await titles([no]))[no] || '', why = no === harness.BORN.quiet ? harness.quietSays(field, (harness.quietOf(set.quiet) || {}).says) : harness.askedBySays(field, !!me.viaLoop);
        const stopped = [...ready, ...makers, ...(auto ? [{ app: auto, h: { model: '' } }] : []), ...(teamApp && parts.length ? [{ app: teamApp, h: { model: '' } }] : []), ...(flowApp && (refs.includes(flowApp.id) || above) ? [{ app: flowApp, h: { model: '' } }] : [])];
        for (const r of stopped) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: why, guard: true });
        for (const r of stopped.slice(0, 6)) await failedAt(site, me, p.id, r.app.id, (r.h && r.h.model) || '', no);
        log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' chose that an intent written this way, or at this hour, asks no AI app');
        return [];
      }
      // @AIPicturesAndVideo: no video, or neither picture nor video, is made, whatever the intent references. Whoever published is told.
      if (set.media !== 'all' && makers.length) {
        const field = (await titles([harness.BORN.media]))[harness.BORN.media] || '';
        for (let i = makers.length - 1; i >= 0; i--) { const k = makers[i]; if (k.kind !== 'video' && set.media !== 'none') continue;
          makers.splice(i, 1); const who = k.agent || k.app; last.set(me.id + ':' + who.id, { ok: false, at: Date.now(), error: harness.mediaSays(field, k.kind === 'video'), guard: true });
          if (!unasked.some(x => x.handle === who.handle)) unasked.push({ handle: who.handle, why: harness.mediaSays(field, k.kind === 'video') }); }
      }
      // @AIMaxModels: the most models one intent is answered by. The best scored among those it asks answer (the score All
      // Models gives each version); the rest are not asked, and whoever published is told how many were.
      if (set.maxModels && ready.length > set.maxModels) {
        const scores = new Map(); try { for (const c of await candidates(me, f, new Set(), shared)) scores.set(c.the.id + ':' + c.h.model, c.score === undefined ? null : c.score); } catch (e) { /* unscored: the order they were asked in */ }
        const cut = harness.most(ready, set.maxModels, r => scores.has(r.app.id + ':' + r.h.model) ? scores.get(r.app.id + ':' + r.h.model) : null), of = ready.length;
        ready.length = 0; ready.push(...cut.kept);
        const field = (await titles([harness.BORN.maxModels]))[harness.BORN.maxModels] || '', f0 = (await idsOf(q, [harness.BORN.maxModels]))[harness.BORN.maxModels], [u] = f0 ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [f0]) : [];
        unasked.push({ handle: u ? u.handle : 'AIMaxModels', why: harness.mostSays(field, cut.kept.length, of, !!set.inIntent.maxModels) });
        log('[ai] #' + p.hashtag + ' asks ' + of + ' models and ' + cut.kept.length + ' answer: the most member ' + me.id + ' chose for one intent');
      }
      if (!ready.length && !makers.length && !auto && !(teamApp && parts.length) && !(flowApp && (refs.includes(flowApp.id) || above))) return out0([]);
    }
    if (b.state === 'spent' && set.over === 'stop') {
      for (const r of [...ready, ...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: await spentSays(b), budget: true });
      log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has spent their AI budget for ' + (b.which === 'day' ? '24 hours' : b.which === 'week' ? '7 days' : '30 days'));
      return [];
    }
    const may = opts.again && !opts.hand ? () => true : turnOf(me);        // this intent's turn among its writer's questions of the hour: one, whatever it sets off (asked again after a restart, it is the question it was)
    let tree = null;
    const shape = async () => {
      const them = await readers.everyone({ id: p.id }); tree = await treeOf(me, p, them);
      const names = await pub.lookup(q, [p.body], []), files = [...(await filesOf(p.id)).slice(0, 12), ...tree.files];
      const over = await talkOver(me, p, them), heard = talks.fit(over.intents);
      const through = acts && !me.viaKey && !me.viaLoop ? (await acts.named(me, p.id).catch(() => [])).length > 0 : false;
      const text = pub.named(String(p.body || ''), names).trim(), told = await toldFor(me, p, text, g, { also: [...over.ids, ...tree.ids], over: over.ids });      // what it will be told is part of what it costs
      const s = shapeOf(me, text, { tree, files: [...over.intents.flatMap(n => n.files), ...files], thread: over.depth, through, extra: Math.min(told.chars, 60000) + heard.chars, asks: await askedBy(p.id) });
      if (boxApp) s.need.code = true;                         // the intent asks for the sandbox: kept to the models that can run code, where one can
      return s;
    };
    // Asked again (askAgain): only an answer of its own to this intent was noted as one to ask again. An intent that sets off a
    // workflow, a team or a ranking has none, and none of those is started a second time; nor is a picture or a video made again,
    // unless its member asks for it (askOnceMore), and then only one that did not come.
    if (opts.again && ((flowApp && (refs.includes(flowApp.id) || above)) || (teamApp && parts.length) || (ranksNamed && !me.viaKey && !me.viaLoop))) return out0([]);
    if (opts.again) for (const r of makers.splice(0)) { const lost = opts.hand ? opts.again.filter(a => N(a.app) === r.app.id).map(a => cutModel(a.model)) : [], list = lost.length ? await listedOn(r.app, r.kind) : []; if (lost.some(x => !x || x === '-' || list.some(v => cutModel(v.model) === x))) makers.push(r); }
    // a workflow: the intent itself is one (it references @AIWorkflow and leads to its steps), or it replies to one of its writer's
    { const isFlow = flowApp && refs.includes(flowApp.id), w = isFlow ? p : above, steps = w ? await teamParts(me, w, p) : [];
      if (w && steps.length && b.state !== 'spent') {
        if (!may()) { last.set(me.id + ':' + flowApp.id, { ok: false, at: Date.now(), error: manySays() }); return []; }
        last.set(me.id + ':' + flowApp.id, { ok: true, at: Date.now(), intent: p.hashtag });
        const wSpaces = w === p ? spaces : await spacesFor(me, w.id), wShared = w === p ? shared : (me.viaKey || me.viaLoop ? new Map() : await sharedFor(me, wSpaces));
        flowRun(site, me, w, p, { m, set, f, steps, flowApp, spaces: wSpaces, shared: wShared, code: !!boxApp || await namesBox(w.id), may }).catch(e => log('[ai] the workflow #' + w.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)));
        const out = [flowApp.handle]; out.batched = []; return out;
      } }
    if (flowApp && refs.includes(flowApp.id) && !ready.length && !auto && !(teamApp && parts.length)) { last.set(me.id + ':' + flowApp.id, { ok: false, at: Date.now(), error: harness.flowNoneSays(flowApp.handle) }); return []; }      // a workflow with no steps does nothing, and says why
    if (teamApp && parts.length && b.state !== 'spent') {    // a team: its parts are answered, then the intent itself with them in view. Whoever published does not wait
      if (!may()) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: manySays() }); return []; }
      last.set(me.id + ':' + teamApp.id, { ok: true, at: Date.now(), intent: p.hashtag });
      teamRun(site, me, p, { m, keep, set, f, parts, leads: ready.slice(0, 2), teamApp, spaces, shared, code: !!boxApp, may }).catch(e => { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] the team for #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
      const out = [teamApp.handle]; out.batched = []; return out;
    }
    if (b.state === 'spent') {                               // spent, and they chose to go on with the lowest cost model: it answers alone, and no picture or video is made
      const s = await shape(), r0 = route.choose(await candidates(me, f, new Set(), shared), { policy: 'lowest', weight: s.w.weight, need: s.need, est: s.est, cap: set.answer }), r = r0 && r0.pick ? r0 : null;
      const told = await spentSays(b);
      for (const x of [...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + x.app.id, r && x.app.auto ? { ok: true, at: Date.now(), intent: p.hashtag } : { ok: false, at: Date.now(), error: told, budget: true });
      for (const x of ready) if (!r) last.set(me.id + ':' + x.app.id, { ok: false, at: Date.now(), error: told, budget: true });
      ready.length = 0; makers.length = 0;
      if (r) ready.push({ app: r.pick.the, h: r.pick.h, via: { over: { b, name: r.pick.name } }, direct: true, policy: 'lowest' });      // and where that one cannot answer, the next lowest cost does (@AIFallback)
    } else if (auto) {
      const s = await shape(), mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(p.hashtag)) : null;      // My Picks: the answers this member picked as best, for intents of this kind where there are any
      const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
      if (!r) last.set(me.id + ':' + auto.id, { ok: false, at: Date.now(), error: harness.noneSays(auto.handle) });
      else if (!r.pick) {      // every model would cost more than the member allows for one answer (@AIBudgetAnswer)
        last.set(me.id + ':' + auto.id, { ok: false, at: Date.now(), error: harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || ''), guard: true });
        if (!opts.again || opts.hand) await failedAt(site, me, p.id, auto.id, '', harness.BORN.answerCap);      // (asked again, what is left is noted once, by askAgain)
      } else {
        last.set(me.id + ':' + auto.id, { ok: true, at: Date.now(), intent: p.hashtag });
        const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]], via = { auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label) }, same = ready.find(x => x.app.id === r.pick.app && x.h.model === r.pick.h.model);
        if (same) { same.via = via; same.direct = true; } else ready.push({ app: r.pick.the, h: r.pick.h, via, direct: true });
        if (!opts.again) log('[ai] @' + auto.handle + ' chose ' + r.pick.name + ' for #' + p.hashtag + ' (' + r.policy + ', ' + s.w.weight + ', ' + r.within + ' of ' + r.among + '), asked by member ' + me.id);
      }
    }
    // A loop leaves out what has stopped answering its writer (misses.js) until a day has passed, so nothing is asked in vain at every run. Where another may answer in
    // its place, that one is asked at once. What was left out is noted at the loop once, for as long as it lasts, and the run says so
    if (me.viaLoop && !opts.again) for (const r of ready.slice()) {
      const x = r.h.shared ? null : misses.among(await stoppedFor(me), r.app.id, r.h.model); if (misses.dueAgain(x)) continue;
      const i = ready.indexOf(r), s0 = set.fallback && r.direct ? await shape() : null;
      const to = s0 ? route.choose((await candidates(me, f, new Set(ready.map(y => y.app.id)), shared)).filter(c => !c.stopped), { policy: r.policy || set.policy, weight: s0.w.weight, need: s0.need, est: s0.est, cap: set.answer }) : null;
      if (to && to.pick) ready[i] = { app: to.pick.the, h: to.pick.h, direct: true, via: { ...(r.via || {}), fell: { from: await titleOf(r.app, r.h.model), trouble: x.why } } };
      else {
        ready.splice(i, 1); unasked.push({ handle: r.app.handle, stopped: true, why: Sx('SayNotAskedItDidNotAnswerTheLastTimes6ztf', "not asked: it did not answer the last {} times", x.times) });
        const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed];
        if (!(await q(`SELECT 1 FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_out = $3 AND num = $4 AND id > $5 AND value LIKE $6 LIMIT 1`, [type, me.id, p.id, r.app.id, x.last, '% ' + STOPPED])).length) await failedAt(site, me, p.id, r.app.id, r.h.model, STOPPED);
      }
      log('[ai] the loop #' + p.hashtag + ' of member ' + me.id + ' leaves out @' + r.app.handle + ', which did not answer the last ' + x.times + ' times (' + x.why + ')' + (to && to.pick ? ': @' + to.pick.the.handle + ' answers in its place' : ''));
    }
    if (!ready.length && !makers.length) return out0([]);
    // More models at once than are asked without a yes: none is asked before their writer has seen the price and said so on the site (askOnceMore). It stands at the
    // intent until then, with how many. A loop's writer said so when they published it, and once is asked again what a restart cut off
    { const many = ready.length + makers.length; if (many > ALLOWS.many && !opts.sure && !opts.again && !me.viaLoop) {
      await failedAt(site, me, p.id, (ready[0] || makers[0]).app.id, String(many), WAITS); log('[ai] #' + p.hashtag + ' asks ' + many + ' models: they wait until member ' + me.id + ' says yes');
      const out = []; out.batched = []; out.waits = many; return out0(out); } }
    // @Batch: an intent that can wait is sent to the batch service of each maker that has one, for less, and answered when the
    // batch comes back (batchLook). An app whose maker has none is asked now, as always. @AIBatchForLoops: where the member
    // chose so, what a loop of theirs asks at each run goes through a batch as if the loop referenced @Batch. Not a loop that
    // emails its answer (@EmailAnswer): its email is sent as the run ends.
    const batchLoop = !!(set.batchLoops && me.viaLoop && !opts.again) && !refs.includes((await idsOf(q, ['emailanswer']).catch(() => ({}))).emailanswer || -1);
    const batchApp = all.find(a => a.batch && refs.includes(a.id)) || (batchLoop ? all.find(a => a.batch) : undefined), shares = batchApp ? await batchOf() : new Map(), batched = [];
    // @AIRanking (rank.js): an intent that references it is answered in order: one model lists the things as entities, every model
    // ranks those same entities, and the one that listed sums up (rankRun). The reference is what asks, and nothing else does: no
    // word of the intent is read for it. Not a limited intent, one written through a key or a loop, one that waits in a batch, or
    // once a budget is spent: each of those is answered as any intent is.
    const ranked = ranksNamed && ready.length > 0 && !keep.length && !me.viaKey && !me.viaLoop && !batchApp && b.state !== 'spent';
    if (batchApp) for (const r of ready) if (shares.has(r.app.id) && r.app.service.batch && !(r.via && r.via.over)) { r.via = { ...(r.via || {}), batch: shares.get(r.app.id) }; r.direct = false; batched.push(r.app.handle); }
    // @CodeSandbox: the intent asks for the sandbox. Each app that answers it, the one that stands in for another included,
    // may run code where its maker has a sandbox (answerNow); one whose maker has none answers as always, and its answer
    // says so.
    if (boxApp) for (const r of ready) r.via = { ...(r.via || {}), code: true };
    // the model that answers as a custom agent is told so (answerNow): one of those asked, the agent's own
    if (agentAsked) { const r = ready.find(x => x.app.id === agentAsked.app && (!agentAsked.model || x.h.model === agentAsked.model)) || ready.find(x => x.app.id === agentAsked.app); if (r) r.via = { ...(r.via || {}), agent: agentAsked.agent }; }
    const together = new Set(ready.map(r => r.app.id));          // the apps this intent is asked of: none of them stands in for another
    if (ranked) {
      if (!may()) { for (const x of [{ app: rankApp }, ...ready]) last.set(me.id + ':' + x.app.id, { ok: false, at: Date.now(), error: manySays() }); log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has asked 60 questions within the hour'); }
      else {
        // the AI app or the model the intent names itself, first in its own order: it goes first
        const order = await q(`SELECT entity_in, min(num) AS at FROM mench.links WHERE intent_in = $1 AND entity_in = ANY($2::bigint[]) AND entity_out IS NULL AND intent_out IS NULL GROUP BY 1 ORDER BY 2 NULLS LAST, 1`, [p.id, [...new Set([...ready.map(r => r.app.id), ...named.map(v => N(v.id))])]]);
        let firstNamed = null;
        for (const o of order) { const id = N(o.entity_in), v = named.find(x => N(x.id) === id); firstNamed = (v ? ready.find(r => r.app.id === N(v.app) && r.h.model === String(v.name)) : ready.find(r => r.app.id === id)) || null; if (firstNamed) break; }
        last.set(me.id + ':' + rankApp.id, { ok: true, at: Date.now(), intent: p.hashtag });
        rankRun(site, me, p, { m, keep, set, f, ready, firstNamed, tree, together, shared, turn: may })
          .catch(e => { last.set(me.id + ':' + rankApp.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] the ranking of #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
      }
    }
    // asked again: of those this intent asks, only the ones a restart cut off, each as it was asked then (the same app and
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

  // What an answer took, kept on the ledger by the answer itself: its lead intent references the entity that stands for each
  // measure, with the number after it, as any intent may ("@InputTokens 1300"). The cost is worked out at the list price of
  // the version that wrote it, where the ledger prices that version (@InputPrice, @OutputPrice: dollars a million tokens,
  // as the value of the link that lists the version), and logged to the cost entity of the currency those prices are in:
  // the entity listed both under @AIUsage and under that currency. All of these are entities and links on the ledger (registry.js).
  // Pictures and video are measured the same way (@ImagesMade, @VideoSeconds) and priced from @ImagePrice (a picture) and
  // @VideoPrice (a second), or by the token for a picture model priced that way; their cost is added to the answer's.
  const FIELD = { input: 'inputtokens', output: 'outputtokens', app: 'aiusage', inPrice: 'inputprice', outPrice: 'outputprice', perToken: 'characterspertoken', image: 'imagesmade', video: 'videoseconds', imgPrice: 'imageprice', vidPrice: 'videoprice', search: 'websearches', searchPrice: 'websearchprice', usd: 'usdollars', time: harness.BORN.seconds, rounds: harness.BORN.rounds,
    cached: 'cachedinputtokens', wrote: 'cachewritetokens', cachedPrice: 'cachedinputprice', writePrice: 'cachewriteprice',
    auto: harness.BORN.auto, batch: harness.BORN.batch, team: harness.BORN.team, flow: harness.BORN.flow, runs: harness.BORN.runs, sandbox: harness.BORN.sandbox, rank: harness.BORN.rank, things: harness.BORN.things, fell: harness.BORN.fallback, dayCap: harness.BORN.day, weekCap: harness.BORN.week, monthCap: harness.BORN.month, overCap: harness.BORN.spent, appCap: harness.BORN.appBudget, modelCap: harness.BORN.modelBudget };      // @PaymentCurrency lists the currencies
  // the entities an answer is measured by and says of itself: they are the platform's to reference, not an AI's in its own words
  const measured = f => [f.rank, f.things, f.input, f.output, f.cached, f.wrote, f.inPrice, f.outPrice, f.cachedPrice, f.writePrice, f.image, f.video, f.imgPrice, f.vidPrice, f.auto, f.batch, f.team, f.flow, f.runs, f.sandbox, f.fell, f.dayCap, f.weekCap, f.monthCap, f.overCap, f.appCap, f.modelCap, f.time, f.rounds, f.search, ...f.costs].filter(Boolean).map(x => N(x.id));
  async function fields() {
    // found by the handles they were born with, so each can be renamed on the ledger
    const ids = await idsOf(q, Object.values(FIELD)), rows = await q(`SELECT id, handle FROM mench.entities WHERE id = ANY($1)`, [Object.values(ids)]);
    const of = h => rows.find(x => N(x.id) === ids[h]) || null;
    const f = { costs: [] }; for (const k of Object.keys(FIELD)) f[k] = of(FIELD[k]);
    // every cost entity, with its currency: an entity under @AIUsage that a currency lists as well
    if (f.app) f.costs = (await q(`SELECT u.id, u.handle, u.name, c.id AS cid, c.handle AS chandle, c.name AS cname, coalesce(c.cover, '') AS ccover FROM mench.links a JOIN mench.entities u ON u.id = a.entity_out
        JOIN mench.links b ON b.entity_out = u.id AND b.type = $2 AND b.intent_in IS NULL AND b.intent_out IS NULL JOIN mench.entities c ON c.id = b.entity_in
        JOIN mench.links pc ON pc.entity_out = c.id AND pc.entity_in = $3 AND pc.type = $2 AND pc.intent_in IS NULL AND pc.intent_out IS NULL
        WHERE a.entity_in = $1 AND a.type = $2 AND a.intent_in IS NULL AND a.intent_out IS NULL ORDER BY ${ledgerOrder.UNDER('a')}`, [f.app.id, INCLUDE, CURRENCIES]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, currency: { id: N(r.cid), handle: r.chandle, name: r.cname, cover: r.ccover } }));
    return f;
  }
  // What a version or a media model costs, from the price lists that list it: { input, output } dollars a million tokens, { each }
  // a picture, { second } a second of video, and the one currency all of those lists are under. Null when unpriced. An AI app is
  // asked what a look at the web costs with a key of its maker: { search }.
  async function priceOf(f, entityId) {
    const lists = [['input', f.inPrice], ['output', f.outPrice], ['cached', f.cachedPrice], ['wrote', f.writePrice], ['each', f.imgPrice], ['second', f.vidPrice], ['search', f.searchPrice]].filter(x => x[1]);
    if (!lists.length || !entityId) return null;
    const rows = await q(`SELECT entity_in, value FROM mench.links WHERE entity_in = ANY($1) AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL ORDER BY id DESC`, [lists.map(x => x[1].id), entityId, INCLUDE]);
    const at = id => { const r = rows.find(x => N(x.entity_in) === N(id)), v = r ? Number(String(r.value || '').replace(/[$,\s]/g, '')) : NaN; return Number.isFinite(v) && v >= 0 ? v : null; };
    const p = {}, from = [];
    for (const [k, u] of lists) { const v = at(u.id); if (v !== null) { p[k] = v; from.push(N(u.id)); } }
    const tokenLists = [f.inPrice, f.outPrice, f.cachedPrice, f.writePrice].filter(Boolean).map(x => N(x.id));
    if (p.input === undefined || p.output === undefined) { from.splice(0, from.length, ...from.filter(id => !tokenLists.includes(id))); delete p.input; delete p.output; delete p.cached; delete p.wrote; }      // tokens are priced both ways or not at all, and the cache's prices only beside them
    if (!from.length) return null;
    const cur = await q(`SELECT l.entity_out AS list, l.entity_in AS currency FROM mench.links l JOIN mench.links pc ON pc.entity_out = l.entity_in AND pc.entity_in = $2 AND pc.type = $3 AND pc.intent_in IS NULL AND pc.intent_out IS NULL
      WHERE l.entity_out = ANY($1) AND l.type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL`, [from, CURRENCIES, INCLUDE]);
    const sets = from.map(id => cur.filter(c => N(c.list) === id).map(c => N(c.currency))), both = sets[0].filter(c => sets.every(x => x.includes(c)));
    return both.length === 1 ? { ...p, currency: both[0] } : null;      // priced in one known currency, or not costed at all
  }
  // A member's own usage: every answer their keys paid for, by app, by version and by month, read back from the ledger:
  // the answers that name them as the one who asked, and what each references under @InputTokens, @OutputTokens and a cost entity.
  // `range`: { from, to, tz } (ranges.js). The answers written from one instant up to another, either left open, and the
  // time zone whose days and months they are counted by. Without one: everything, by the days of UTC.
  async function spent(me, range = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const f = await fields(), all = await apps(), zero = () => ({ answers: 0, input: 0, output: 0, cached: 0, images: 0, seconds: 0, took: 0, timed: 0, priced: 0, cost: {} });
    if (!f.input || !f.output) return { ok: true, apps: [], months: [], days: [], total: zero(), currencies: [] };
    const rows = await q(`WITH versions AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out AND ${BORN('v')} LIKE '%versions'
          JOIN mench.links lu ON lu.entity_in = v.id AND lu.type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($5) AND lv.type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL)
      SELECT a.creator AS version, (SELECT app FROM versions WHERE id = a.creator LIMIT 1) AS app, to_char((c.time AT TIME ZONE $6)::date, 'YYYY-MM-DD') AS day, l.entity_in AS field, count(*)::int AS n,
        sum(CASE WHEN l.value ~ '^[0-9]+(\.[0-9]+)?$' THEN l.value::numeric ELSE 0 END)::float8 AS total
      FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in JOIN mench.chains c ON c.id = a.id
        JOIN mench.links l ON l.intent_in = a.id AND l.entity_in = ANY($3) AND l.entity_out IS NULL AND l.intent_out IS NULL
      WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM versions)
        AND ($7::timestamptz IS NULL OR c.time >= $7) AND ($8::timestamptz IS NULL OR c.time < $8)
      GROUP BY 1, 2, 3, 4 ORDER BY 3 DESC`, [me.id, PAYS, [f.input.id, f.output.id, ...[f.image, f.video, f.cached, f.time].filter(Boolean).map(x => x.id), ...f.costs.map(c => c.id)], INCLUDE, all.map(a => a.id), range.tz || 'UTC', range.from || null, range.to || null]);
    const ids = [...new Set(rows.map(r => N(r.version)))];
    const who = ids.length ? await q(`SELECT id, handle, name, cover FROM mench.entities WHERE id = ANY($1)`, [ids]) : [];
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
      const v = who.find(x => N(x.id) === N(r.version)) || { id: r.version, handle: '', name: '' }, app = all.find(a => a.id === N(r.app)) || { id: 0, handle: '', name: Sx('SayOther', "Other"), cover: '' };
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
     A run is already intents and links: the answer, by the model that wrote it, with what it took, why it was chosen and
     what it was told on its own lines; an app that did not answer, a link of the hidden type @FailedAnswer at the intent.
     These read them back for the member whose keys paid: each answer in a stretch of time, and how each model did. */
  // each answer a member's keys paid for, newest first, with what it says of itself; and the apps that did not answer
  async function traces(me, range = {}, most = 60) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const f = await fields(), all = await apps(), B = harness.BORN, T = await idsOf(q, [B.failed, B.bestAnswer, 'context']);
    const empty = { answers: [], failed: [], models: [] };
    if (!f.input || !all.length) return empty;
    const rows = await q(`WITH versions AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out AND ${BORN('v')} LIKE '%versions'
          JOIN mench.links lu ON lu.entity_in = v.id AND lu.type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($4) AND lv.type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL)
      SELECT a.id, a.hashtag, a.creator AS version, (SELECT app FROM versions WHERE id = a.creator LIMIT 1) AS app, c.time,
        (SELECT b.hashtag FROM mench.links r JOIN mench.intents b ON b.id = r.intent_out WHERE r.intent_in = a.id AND r.type = $7 AND r.entity_in IS NULL AND r.entity_out IS NULL ORDER BY r.id LIMIT 1) AS question
      FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in JOIN mench.chains c ON c.id = a.id
      WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM versions)
        AND ($5::timestamptz IS NULL OR c.time >= $5) AND ($6::timestamptz IS NULL OR c.time < $6)
      ORDER BY a.id DESC LIMIT ${Number(most) || 60}`, [me.id, PAYS, INCLUDE, all.map(a => a.id), range.from || null, range.to || null, REPLY]);
    const ids = rows.map(r => N(r.id)), who = ids.length ? await q(`SELECT id, handle, name, cover FROM mench.entities WHERE id = ANY($1)`, [[...new Set(rows.map(r => N(r.version)))]]) : [];
    // what each says of itself: the values of its lines that name a measure, a choice of the harness, or what it was told of its context
    const measures = { input: f.input, output: f.output, cached: f.cached, wrote: f.wrote, seconds: f.time, rounds: f.rounds, runs: f.runs, searches: f.search, images: f.image, auto: f.auto, fell: f.fell, batch: f.batch, over: f.overCap, team: f.team, flow: f.flow };
    const name = new Map([[N(T.context) || 0, 'told']]); for (const [k, u] of Object.entries(measures)) if (u) name.set(N(u.id), k);
    for (const c of f.costs) name.set(c.id, 'cost:' + c.handle);
    const lines = ids.length ? await q(`SELECT intent_in, entity_in, value FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND entity_in = ANY($2::bigint[]) AND entity_out IS NULL AND intent_out IS NULL ORDER BY id`, [ids, [...name.keys()]]) : [];
    const best = new Set(ids.length && T[B.bestAnswer] ? (await q(`SELECT intent_out FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_out = ANY($3::bigint[]) AND intent_in IS NULL AND entity_out IS NULL`, [T[B.bestAnswer], me.id, ids])).map(r => N(r.intent_out)) : []);
    const num = v => { const x = Number(String(v || '').replace(/[$,\s]/g, '')); return Number.isFinite(x) ? x : 0; };
    // who each was for, and who asked where it was somebody else with a key this member shares: the lines that say so
    const people = ids.length ? await q(`SELECT l.intent_in, l.value, u.id, u.handle, u.name FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value = ANY($2) ORDER BY l.id`, [ids, [BILLED, ASKED_SHARED]]) : [];
    const answers = rows.map(r => {
      const v = who.find(x => N(x.id) === N(r.version)) || {}, app = all.find(a => a.id === N(r.app)) || {}, out = { intent: r.hashtag, question: r.question || '', at: r.time, version: { handle: v.handle || '', name: v.name || v.handle || '', cover: v.cover || '' }, app: app.handle || '', best: best.has(N(r.id)), cost: {}, told: '' };
      for (const l of lines) if (N(l.intent_in) === N(r.id)) { const k = name.get(N(l.entity_in)) || '';
        if (k.startsWith('cost:')) out.cost[k.slice(5)] = num(l.value); else if (['auto', 'fell', 'batch', 'over', 'team', 'flow', 'told'].includes(k)) out[k] = String(l.value || ''); else if (k) out[k] = num(l.value); }
      const mine = people.filter(x => N(x.intent_in) === N(r.id)), asker = mine.find(x => x.value === ASKED_SHARED && N(x.id) !== me.id);
      out.billed = mine.filter(x => x.value === BILLED).map(x => ({ handle: x.handle, name: x.name || x.handle }));
      if (asker) out.asker = { handle: asker.handle, name: asker.name || asker.handle };
      return out;
    });
    // the apps that were asked and did not answer, in the same stretch of time
    const failed = T[B.failed] ? (await q(`SELECT p.hashtag, l.num AS app, l.value, c.time FROM mench.links l JOIN mench.intents p ON p.id = l.intent_out JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.entity_in = $2 AND l.intent_in IS NULL AND l.entity_out IS NULL AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4) ORDER BY l.id DESC LIMIT 200`, [T[B.failed], me.id, range.from || null, range.to || null]))
      .map(r => ({ question: r.hashtag, at: r.time, app: (all.find(a => a.id === N(r.app)) || {}).handle || '', appName: (all.find(a => a.id === N(r.app)) || {}).name || '', ...harness.stopRead(r.value) })) : [];
    return { answers, failed };
  }
  // an intent whose answer was emailed to its asker (@AIAnswerNotifications): once for an intent, as far as this server remembers (the last 2,000)
  // is this the first answer an AI wrote this member to the intent? Read from the ledger, so a restart between two answers sends no second email
  const firstToStand = async (me, asked, answer) => !(await q(`SELECT 1 FROM mench.links r JOIN mench.links k ON k.intent_in = r.intent_in AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($5)
    WHERE r.intent_out = $1 AND r.type = $4 AND r.entity_in IS NULL AND r.entity_out IS NULL AND r.intent_in < $2 LIMIT 1`, [N(asked), N(answer), me.id, REPLY, ASKS])).length;
  // @AIShowCost: the handles, as they are today, of the entities an answer says what it took with (its counts and its costs),
  // for a member who chose not to be shown them on intents; nothing for everyone else
  async function hiddenCounts(me) {
    if (!me || (await harnessOf(me)).showCost) return undefined;
    const f = await fields();
    return [f.input, f.output, f.cached, f.wrote, f.time, f.rounds, f.runs, f.search, f.image, f.video, ...f.costs].filter(x => x && x.handle).map(x => String(x.handle).toLowerCase());
  }
  const RULE_STOPS = [guardRules.BORN.never, harness.BORN.answerCap, harness.BORN.spent, harness.BORN.askedBy, harness.BORN.quiet, agentRules.BORN.limit];      // an intent one of its member's own rules stopped: noted like an app that did not answer, and not a failure of a model
  // The split (shared keys, and who an answer is billed to): what this member's keys paid for over a stretch of time, added
  // up by each entity an answer says it is billed to (a space, a listing, an owner) and, where somebody else asked with
  // a key this member shares, by who asked. { billed: [{ handle, name, cover, answers, cost: { cost entity's handle: sum } }], askers: [...] }
  async function split(me, range = {}) {
    const f = await fields(), all = await apps(), none = { billed: [], askers: [] };
    if (!me || !f.costs.length || !all.length) return none;
    const rows = await q(`WITH makers AS (SELECT lu.entity_out AS id FROM mench.links lv JOIN mench.entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
          JOIN mench.links lu ON lu.entity_in = x.id AND lu.type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL UNION SELECT unnest($5::bigint[])),
        mine AS (SELECT DISTINCT a.id FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in JOIN mench.chains c ON c.id = a.id
          WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.creator IN (SELECT id FROM makers)
            AND ($6::timestamptz IS NULL OR c.time >= $6) AND ($7::timestamptz IS NULL OR c.time < $7))
      SELECT t.value AS kind, t.entity_in AS who, n.entity_in AS cost, count(DISTINCT m.id)::int AS answers, coalesce(sum(CASE WHEN n.value ~ '^[0-9]+([.][0-9]+)?$' THEN n.value::numeric ELSE 0 END), 0)::float8 AS total
      FROM mine m JOIN mench.links t ON t.intent_in = m.id AND t.entity_out IS NULL AND t.intent_out IS NULL AND t.value = ANY($8) AND t.entity_in <> $1
        LEFT JOIN mench.links n ON n.intent_in = m.id AND n.entity_in = ANY($3::bigint[]) AND n.entity_out IS NULL AND n.intent_out IS NULL
      GROUP BY 1, 2, 3`, [me.id, PAYS, f.costs.map(c => c.id), INCLUDE, all.map(a => a.id), range.from || null, range.to || null, [BILLED, ASKED_SHARED]]);
    if (!rows.length) return none;
    const entities = await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...new Set(rows.map(r => N(r.who)))]]);
    const by = { [BILLED]: new Map(), [ASKED_SHARED]: new Map() };
    for (const r of rows) { const u = entities.find(x => N(x.id) === N(r.who)); if (!u) continue;
      const row = by[r.kind].get(N(r.who)) || { handle: u.handle, name: u.name || u.handle, cover: u.cover, answers: 0, cost: {} }; by[r.kind].set(N(r.who), row);
      row.answers = Math.max(row.answers, r.answers);
      const c = f.costs.find(x => x.id === N(r.cost)); if (c) row.cost[c.handle] = Math.round(((row.cost[c.handle] || 0) + N(r.total)) * 1e6) / 1e6; }
    const sorted = m => [...m.values()].sort((a, b) => Object.values(b.cost).reduce((t, x) => t + x, 0) - Object.values(a.cost).reduce((t, x) => t + x, 0) || b.answers - a.answers).slice(0, 60);
    return { billed: sorted(by[BILLED]), askers: sorted(by[ASKED_SHARED]) };
  }
  // How each model did for a member over a stretch of time: how often its answer was picked as the best, and how often it
  // was asked and did not answer. { picked: Map(version entity → times), failed: Map(app id:model → times) }
  async function standing(me, range = {}) {
    const B = harness.BORN, T = await idsOf(q, [B.failed, B.bestAnswer]), picked = new Map(), failed = new Map();
    if (T[B.bestAnswer]) for (const r of await q(`SELECT a.creator AS version, count(*)::int AS n FROM mench.links b JOIN mench.intents a ON a.id = b.intent_out JOIN mench.chains c ON c.id = a.id
      WHERE b.type = $1 AND b.entity_in = $2 AND b.intent_in IS NULL AND b.entity_out IS NULL AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4) GROUP BY 1`, [T[B.bestAnswer], me.id, range.from || null, range.to || null])) picked.set(N(r.version), r.n);
    if (T[B.failed]) for (const r of await q(`SELECT l.num AS app, split_part(l.value, ' ', 1) AS model, count(*)::int AS n FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.entity_in = $2 AND l.intent_in IS NULL AND l.entity_out IS NULL AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4)
        AND NOT (split_part(l.value, ' ', 2) = ANY($5)) GROUP BY 1, 2`, [T[B.failed], me.id, range.from || null, range.to || null, RULE_STOPS])) failed.set(N(r.app) + ':' + r.model, r.n);
    // by the handles a page knows them by: a version's entity, or (for a model that never answered) its app and its own name
    const all = await apps(), entities = picked.size ? await q(`SELECT id, handle FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...picked.keys()]]) : [], out = { picked: [], failed: [] };
    for (const [id, n] of picked) { const u = entities.find(x => N(x.id) === id); if (u) out.picked.push({ version: u.handle, n }); }
    const lists = new Map();
    for (const [k, n] of failed) { const i = k.indexOf(':'), app = all.find(a => a.id === N(k.slice(0, i))), model = k.slice(i + 1);
      if (app && !lists.has(app.id)) lists.set(app.id, await listedOn(app));
      const v = app ? lists.get(app.id).find(x => x.model === model) : null;
      out.failed.push({ app: app ? app.handle : '', appName: app ? app.name : '', model, version: v ? v.handle : '', name: v ? v.name : model, n }); }
    return out;
  }
  // Every member's picks, by the version that wrote the answer: for the index of every model (apps/3895802.js). Read at most once a minute.
  let pickedAll = { at: 0, by: new Map() };
  async function picksAll() {
    if (Date.now() - pickedAll.at < 60000) return pickedAll.by;
    const type = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer], by = new Map();
    if (type) for (const r of await q(`SELECT a.creator AS version, count(*)::int AS n FROM mench.links b JOIN mench.intents a ON a.id = b.intent_out
      WHERE b.type = $1 AND b.intent_in IS NULL AND b.entity_out IS NULL AND b.entity_in IS NOT NULL GROUP BY 1`, [type])) by.set(N(r.version), r.n);
    pickedAll = { at: Date.now(), by };
    return by;
  }
  // The answer its asker picks as the best of those their intent was given (@BestAnswer): a link from the member at the
  // answer. One for each question: picking another moves it, and picking the same again takes it back.
  async function pickBest(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const type = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer];
    if (!type) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This {app} is not ready on this {ledger} yet"));
    if (!picking(me.id, HOUR.picks)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    // an answer: an intent by a version of an AI app, that says it was written for this member (the line that names who asked)
    const [a] = await q(`SELECT a.id, a.hashtag FROM mench.intents a WHERE lower(a.hashtag) = lower($1)
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = a.id AND k.entity_in = $2 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($3))
      AND EXISTS (SELECT 1 FROM mench.links lu JOIN mench.entities v ON v.id = lu.entity_in AND ${BORN('v')} LIKE '%versions'
          JOIN mench.links lv ON lv.entity_out = v.id AND lv.entity_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL
        WHERE lu.entity_out = a.creator AND lu.type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL)`, [String(body.intent || '').replace(/^#/, '').slice(0, 80), me.id, ASKS, INCLUDE, (await apps()).map(x => x.id)]);
    if (!a) throw new Say(Sx('SayOnlyTheMemberAnAnswerWasWrittenForPicksItAsT8x20', "Only the {member} an answer was written for picks it as the best"));
    return write(async run => {
      const has = await run(`SELECT id FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_out = $3 AND intent_in IS NULL AND entity_out IS NULL`, [type, me.id, a.id]);
      pickedAll.at = 0;
      if (has.length) { for (const l of has) await add(run, site, me.id, VOID, { voids: N(l.id) }); return { ok: true, intent: a.hashtag, on: false }; }
      // the other answers to the same question that this member picked before: let go, so each question has one
      const others = await run(`SELECT b.id FROM mench.links b JOIN mench.links r1 ON r1.intent_in = b.intent_out AND r1.type = $4 AND r1.entity_in IS NULL AND r1.entity_out IS NULL
          JOIN mench.links r0 ON r0.intent_in = $3 AND r0.type = $4 AND r0.intent_out = r1.intent_out AND r0.entity_in IS NULL AND r0.entity_out IS NULL
        WHERE b.type = $1 AND b.entity_in = $2 AND b.intent_in IS NULL AND b.entity_out IS NULL AND b.intent_out <> $3`, [type, me.id, a.id, REPLY]);
      for (const l of others) await add(run, site, me.id, VOID, { voids: N(l.id) });
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_intent_out => $5)`, [site.id, me.id, type, me.id, a.id]);
      return { ok: true, intent: a.hashtag, on: true, moved: others.length };
    });
  }

  /* ---------- the harness (harness.js, apps/5705432.js) ----------
     Which model answers, what answers may cost, and who answers when an app cannot: each a choice its member makes under
     @AIHarness, read here from the links that place them under its options and fields, and each thing decided for them
     said on the answer it was decided for. Nothing below asks an AI anything. */
  // What a member chose: { policy: balanced | lowest | best, fallback, day, month (US dollars, or null), over: stop | cheapest }
  // `intent`: the intent, or intents, being answered (an id, a list of them, or { rows } for a draft): what it says of a setting holds over the member's own (harness.js, settings)
  async function harnessOf(me, intent) {
    const B = harness.BORN, at = await idsOf(q, [...harness.CHOSEN, ...Object.keys(harness.TWINS), B.lead]), ids = Object.values(at).filter(id => id !== at[B.lead]);
    // the AI app chosen to go first in a ranking (@AIOrchestrator): this entity is placed under one of the field's choices (the
    // newest, should there be two), and that choice is placed under its AI app (server.js, leadChoices)
    const [lead] = at[B.lead] ? await q(`SELECT a.entity_in AS app FROM mench.links l JOIN mench.links o ON o.entity_in = $2 AND o.entity_out = l.entity_in AND o.type = ANY($3) AND o.intent_in IS NULL AND o.intent_out IS NULL
        JOIN mench.links a ON a.entity_out = l.entity_in AND a.entity_in = ANY($4::bigint[]) AND a.type = ANY($3) AND a.intent_in IS NULL AND a.intent_out IS NULL
      WHERE l.entity_out = $1 AND l.type = ANY($3) AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id + 0 DESC LIMIT 1`, [me.id, at[B.lead], PLACED, (await apps()).filter(x => x.service).map(x => x.id)]) : [];
    const rows = ids.length ? await q(`SELECT l.entity_in, l.value FROM mench.links l WHERE l.entity_out = $1 AND l.entity_in = ANY($2::bigint[]) AND l.type = ANY($3) AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [me.id, ids, PLACED]) : [];
    return harness.settings(at, rows, intent && ids.length ? await refsIn(intent, ids) : [], { lead: lead ? N(lead.app) : null, byKey: !!me.viaKey });
  }
  // the references of an intent, or of several, that name one of these, in the order they are written: [{ entity_in, value }]
  const refsIn = async (intent, ids) => { if (intent && intent.rows) return intent.rows.filter(r => ids.includes(N(r.entity_in)));
    const intents = [...new Set((Array.isArray(intent) ? intent : [intent]).map(N).filter(Boolean))]; if (!intents.length) return [];
    return q(`SELECT l.entity_in, l.value FROM mench.links l WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_in = ANY($2::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY array_position($1::bigint[], l.intent_in), ${ledgerOrder.LEADS('l')}`, [intents, ids]); };
  // What a member paid for and got nothing: a service that had begun and gave no answer, a new model tried, a reading for an AI
  // feature that came back empty (@FailedAnswer, failedAt). It counts toward their budgets as an answer does
  async function nothingBy(me, { from = null, to = null } = {}) {
    const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!type) return [];
    return (await q(`SELECT l.num AS app, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.value ~ ' [0-9]+ [0-9]+ [0-9.-]+$'
      AND ($3::timestamptz IS NULL OR c.time >= $3) AND ($4::timestamptz IS NULL OR c.time < $4)`, [me.id, type, from, to])).map(r => ({ app: N(r.app), at: +new Date(r.time), ...harness.stopRead(r.value) })).filter(x => x.took);
  }
  // What a member's answers cost in the last 24 hours and the last 30 days, in US dollars: the @AICostUSD values on the
  // intents an AI's own entities wrote (a version, a picture or video model, an app) that name the member as the one who
  // asked. An intent anyone else wrote does not count, whatever it says. Kept twenty seconds; an answer written clears it.
  const paid = new Map(), flying = new Map();                // flying: what the answers being written right now are taken to cost, for each member
  // `kinds`: the lines that count an intent to this entity: PAYS for a member (they asked with their own key, or their shared key paid), BILLED for a space
  async function paidBy(me, f, kinds = PAYS) {
    const pk = kinds === PAYS ? me.id : me.id + ':' + kinds.join('|');
    const had = paid.get(pk); if (had && Date.now() - had.at < 20000) return had.v;
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, all = await apps();
    let v = { day: 0, week: 0, month: 0 };
    if (usd && all.length) {
      const [r] = await q(`WITH makers AS (SELECT lu.entity_out AS id FROM mench.links lv JOIN mench.entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
            JOIN mench.links lu ON lu.entity_in = x.id AND lu.type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
            WHERE lv.entity_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL UNION SELECT unnest($5::bigint[]))
        SELECT coalesce(sum(CASE WHEN c.time >= now() - interval '24 hours' THEN n.v ELSE 0 END), 0)::float8 AS day, coalesce(sum(CASE WHEN c.time >= now() - interval '7 days' THEN n.v ELSE 0 END), 0)::float8 AS week, coalesce(sum(n.v), 0)::float8 AS month
        FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in JOIN mench.chains c ON c.id = a.id
          JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.links l WHERE l.intent_in = a.id AND l.entity_in = $3 AND l.entity_out IS NULL AND l.intent_out IS NULL) n ON true
        WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND c.time >= now() - interval '30 days' AND a.creator IN (SELECT id FROM makers)`, [me.id, kinds, usd.id, INCLUDE, all.map(a => a.id)]);
      v = { day: N(r.day), week: N(r.week), month: N(r.month) };
      if (kinds === PAYS) for (const x of await nothingBy(me, { from: new Date(Date.now() - 30 * 86400000) })) { const c = x.took.cost || 0, ago = Date.now() - x.at; v.month += c; if (ago < 7 * 86400000) v.week += c; if (ago < 86400000) v.day += c; }
    }
    if (paid.size > 5000) paid.clear();
    paid.set(pk, { at: Date.now(), v });
    return v;
  }
  // What the ledger calls entities of the harness at this moment, by the handles they were born with: every name the harness
  // says is the ledger's, so a renamed option is called what it is called now.
  async function titles(borns) {
    const at = await idsOf(q, borns), rows = Object.keys(at).length ? await q(`SELECT id, handle, name FROM mench.entities WHERE id = ANY($1::bigint[])`, [Object.values(at)]) : [], out = {};
    for (const b of borns) { const r = rows.find(x => N(x.id) === at[b]); out[b] = r ? (r.name || r.handle) : ''; }
    return out;
  }
  const POLICY = { balanced: harness.BORN.balanced, lowest: harness.BORN.lowest, best: harness.BORN.best, picks: harness.BORN.picks };
  const spentSays = async b => harness.spentSays(b, (await titles(['aiusage'])).aiusage);      // the budget is raised on AI Settings, by the name the ledger gives it
  // Where a member's budgets stand: { caps, spent, which, share, state }. state: none (no budget set), ok, near (four
  // fifths of one spent) or spent; `which` is the budget nearest its end, day or month.
  async function budgetOf(me, f, set, always = false, kinds = PAYS) {
    const caps = { day: set.day, week: set.week || null, month: set.month };      // the week (@AIBudgetFor7Days)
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
    const rows = await q(`SELECT type, entity_out, value FROM mench.links WHERE entity_in = $1 AND type = ANY($2::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [me.id, types]);
    for (const r of rows) { const v = Number(String(r.value || '').replace(/[$,\s]/g, '')); const to = N(r.type) === t[B.appBudget] ? out.apps : out.models;
      if (Number.isFinite(v) && v > 0) to.set(N(r.entity_out), v); else to.delete(N(r.entity_out)); }
    return out;
  }
  async function paidEach(me, f) {
    const had = eachPaid.get(me.id); if (had && Date.now() - had.at < 20000) return had.v;
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, all = await apps(), v = { apps: new Map(), models: new Map() };
    if (usd && all.length) {
      const rows = await q(`WITH makers AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.links lv JOIN mench.entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
            JOIN mench.links lu ON lu.entity_in = x.id AND lu.type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
            WHERE lv.entity_in = ANY($5::bigint[]) AND lv.type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL UNION SELECT a, a FROM unnest($5::bigint[]) a)
        SELECT a.creator AS model, (SELECT m.app FROM makers m WHERE m.id = a.creator ORDER BY m.app LIMIT 1) AS app, coalesce(sum(n.v), 0)::float8 AS v
        FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in JOIN mench.chains c ON c.id = a.id
          JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.links l WHERE l.intent_in = a.id AND l.entity_in = $3 AND l.entity_out IS NULL AND l.intent_out IS NULL) n ON true
        WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND c.time >= now() - interval '30 days' AND a.creator IN (SELECT id FROM makers)
        GROUP BY a.creator`, [me.id, PAYS, usd.id, INCLUDE, all.map(a => a.id)]);
      for (const r of rows) { const x = N(r.v) || 0; v.models.set(N(r.model), (v.models.get(N(r.model)) || 0) + x); if (r.app) v.apps.set(N(r.app), (v.apps.get(N(r.app)) || 0) + x); }
      for (const x of await nothingBy(me, { from: new Date(Date.now() - 30 * 86400000) })) if (x.took.cost) { const app = all.find(a => a.id === x.app), of = app && (await listedOn(app)).find(u => u.model.replace(/\s+/g, '') === x.model);
        if (app) v.apps.set(app.id, (v.apps.get(app.id) || 0) + x.took.cost); if (of) v.models.set(N(of.id), (v.models.get(N(of.id)) || 0) + x.took.cost); }
    }
    if (eachPaid.size > 5000) eachPaid.clear();
    eachPaid.set(me.id, { at: Date.now(), v });
    return v;
  }
  // What the answers written as an agent cost in the last 30 days, whoever asked and whoever paid, in US dollars, with what is in the air
  async function paidAs(agentId) {
    const f = await fields(), field = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, usd = field ? N(field.id) : 0; if (!usd) return 0;
    const [r] = await q(`SELECT coalesce(sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END), 0)::float8 AS v FROM mench.links g JOIN mench.chains c ON c.id = g.intent_in JOIN mench.links l ON l.intent_in = g.intent_in AND l.entity_in = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL
      WHERE g.entity_in = $1 AND g.intent_in IS NOT NULL AND g.entity_out IS NULL AND g.intent_out IS NULL AND c.time >= now() - interval '30 days'
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = g.intent_in AND k.entity_in IS NOT NULL AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($3))`, [N(agentId), usd, PAYS]);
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
    const [u] = await q(`SELECT id, handle, name FROM mench.entities WHERE lower(handle) = lower($1)`, [String(body && body.to || '').replace(/^@/, '').slice(0, 60)]);
    if (!u) throw new Say(Sx('SayNoSuchEntity', "No such {entity}"));
    const all = await apps(), app = all.find(a => a.id === N(u.id));
    let type = app ? t[B.appBudget] : 0;
    if (!app) { const [v] = await q(`SELECT 1 FROM mench.links lv JOIN mench.entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
        JOIN mench.links lu ON lu.entity_in = x.id AND lu.entity_out = $2 AND lu.type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
      WHERE lv.entity_in = ANY($1::bigint[]) AND lv.type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL LIMIT 1`, [all.map(a => a.id), u.id, INCLUDE]);
      if (v) type = t[B.modelBudget]; }
    if (!type) throw new Say(Sx('SayALimitIsSetOnAnAIModelOrOneOfItsVersions3okz', "A limit is set on {an AI model} or one of its {versions}"));
    const typed = String(body.value ?? '').replace(/[$,\s]/g, ''), value = typed === '' ? null : Number(typed);
    if (value !== null && !(Number.isFinite(value) && value > 0 && value < 1e7)) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
    const kept = value === null ? null : String(Math.round(value * 100) / 100);
    return write(async run => {
      const had = await run(`SELECT id, value FROM mench.links WHERE entity_in = $1 AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [me.id, u.id, type]);
      if (kept === null ? !had.length : had.length === 1 && String(had[0].value) === kept) return { ok: true, chains: 0, to: u.handle, value: kept };
      for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) });
      if (kept !== null) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6)`, [site.id, me.id, type, me.id, u.id, kept]);
      return { ok: true, chains: had.length + (kept === null ? 0 : 1), to: u.handle, value: kept };
    });
  }
  // what a member is shown of their budgets and choices (AI Usage): never a key
  async function budget(me) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const set = await harnessOf(me), f = await fields(), b = await budgetOf(me, f, set, true), at = await idsOf(q, [harness.BORN.profile, harness.BORN.auto, harness.BORN.guard]);
    const named = async id => id ? (await q(`SELECT handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = $1`, [id]))[0] || null : null;
    // the member's guardrails (guard.js), as AI Usage says them: which masks are on by the names the ledger gives them, and how many words each list holds (never the words)
    const gs = await guard.of(me).catch(() => null), gu = gs ? gs.entities : {};
    const rules = !gs ? null : { profile: await named(at[harness.BORN.guard]), masks: guardRules.KINDS.filter(k => gs.kinds.has(k) && gu[k]).map(k => ({ handle: gu[k].handle, name: gu[k].name })),
      lists: [['words', gs.words], ['never', gs.never], ['neverAnswer', gs.neverAnswer]].filter(([k]) => gu[k]).map(([k, list]) => ({ handle: gu[k].handle, name: gu[k].name, count: list.length })), mask: gu.mask ? { handle: gu.mask.handle, name: gu.mask.name } : null };
    // the limits on one app or one model, with what each cost in the last 30 days, by the names the ledger gives them (AI Settings)
    // every app the member connected and every model that answered them in the last 30 days, with any they set a limit on
    const lim = await limitsOf(me), each = await paidEach(me, f), all = await apps(), mine = new Set((await connections(q, me).catch(() => [])).map(c => N(c.app)));
    const appIds = [...new Set([...mine, ...lim.apps.keys(), ...[...each.apps.keys()].filter(id => each.apps.get(id) > 0)])].filter(id => all.some(a => a.id === id));
    const modelIds = [...new Set([...lim.models.keys(), ...[...each.models.keys()].filter(id => each.models.get(id) > 0 && !all.some(a => a.id === id))])];
    const ids = [...appIds, ...modelIds], who = ids.length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`, [ids]) : [];
    const said = (list, caps, spentOf) => list.map(id => { const u = who.find(x => N(x.id) === id); return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover, cap: caps.get(id) || null, spent: Math.round((spentOf.get(id) || 0) * 1e6) / 1e6 } : null; })
      .filter(Boolean).sort((x, y) => (y.cap ? 1 : 0) - (x.cap ? 1 : 0) || y.spent - x.spent || String(x.name).localeCompare(String(y.name)));
    const T = lim.types, type = async id => id ? (await q(`SELECT handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about FROM mench.entities WHERE id = $1`, [id]))[0] || null : null;
    return { ok: true, policy: set.policy, fallback: set.fallback, over: set.over, caps: b.caps, spent: { day: Math.round(b.spent.day * 1e6) / 1e6, week: Math.round((b.spent.week || 0) * 1e6) / 1e6, month: Math.round(b.spent.month * 1e6) / 1e6 }, state: b.state, which: b.which,
      limits: { apps: said(appIds, lim.apps, each.apps), models: said(modelIds, lim.models, each.models), app: await type(T[harness.BORN.appBudget]), model: await type(T[harness.BORN.modelBudget]) },
      alerts: set.alerts,
      profile: await named(at[harness.BORN.profile]), auto: await named(at[harness.BORN.auto]),
      fields: { day: f.dayCap ? { handle: f.dayCap.handle } : null, week: f.weekCap ? { handle: f.weekCap.handle } : null, month: f.monthCap ? { handle: f.monthCap.handle } : null },
      answer: set.answer, loopEvery: set.loopEvery, rules,
      features: await features.shown(me).catch(e => { log('[ai] the AI features of member ' + me.id + ' could not be read: ' + String(e && e.message || e).slice(0, 160)); return null; }),      // AI Features (apps/3895805.js)
    };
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
  // candidates (app id:model id): { by: Map, kind }. For intents of one kind (the first word of the question's hashtag)
  // where the member has picks of that kind, else over all their picks, with kind ''.
  async function picksOf(me, kind) {
    const type = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer], none = { by: new Map(), kind: '' };
    if (!type) return none;
    const rows = await q(`SELECT a.creator AS version, qp.hashtag FROM mench.links b JOIN mench.intents a ON a.id = b.intent_out JOIN mench.chains c ON c.id = b.id
        LEFT JOIN mench.links r ON r.intent_in = a.id AND r.type = $3 AND r.entity_in IS NULL AND r.entity_out IS NULL LEFT JOIN mench.intents qp ON qp.id = r.intent_out
      WHERE b.type = $1 AND b.entity_in = $2 AND b.intent_in IS NULL AND b.entity_out IS NULL AND c.time >= now() - interval '180 days'`, [type, me.id, REPLY]);
    if (!rows.length) return none;
    const idOf = new Map();                                  // a version's entity → the candidate it is
    for (const a of (await apps()).filter(x => x.service)) for (const v of await versions(a)) idOf.set(v.id, a.id + ':' + v.model);
    const count = list => { const by = new Map(); for (const r of list) { const id = idOf.get(N(r.version)); if (id) by.set(id, (by.get(id) || 0) + 1); } return by; };
    const same = kind ? rows.filter(r => route.kindOf(r.hashtag) === kind) : [], ofKind = count(same);
    return ofKind.size ? { by: ofKind, kind } : { by: count(rows), kind: '' };
  }
  // how many characters a model counts as one token, as the ledger says for it or, where it says nothing, for its maker's models; null: four, as anywhere
  async function perToken(f, id) {
    if (!f.perToken || !id) return null;
    const [r] = await q(`SELECT l.value FROM mench.links l WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL AND (l.entity_out = $3 OR l.entity_out IN (SELECT a.entity_in FROM mench.links v JOIN mench.links a ON a.entity_out = v.entity_in AND a.type = $2 AND a.intent_in IS NULL AND a.intent_out IS NULL
      WHERE v.entity_out = $3 AND v.type = $2 AND v.intent_in IS NULL AND v.intent_out IS NULL)) ORDER BY (l.entity_out = $3) DESC, l.id DESC LIMIT 1`, [N(f.perToken.id), INCLUDE, N(id)]), v = Number(r && r.value);
    return v >= 1 && v <= 8 ? v : null;
  }
  // What each model's answers took, by the last ones on the ledger, whoever asked (apps/5705432.js, took): read again as the prices are, behind whoever asks
  const lately$ = { at: 0, by: new Map(), now: null };
  async function tookLately(f) {
    if (Date.now() - lately$.at > 300000 && !lately$.now && f.input && f.output) lately$.now = q(`SELECT i.creator AS model, max(l.value) FILTER (WHERE l.entity_in = $1) AS input, max(l.value) FILTER (WHERE l.entity_in = $2) AS output
        FROM (SELECT intent_in, entity_in, value FROM mench.links WHERE entity_in = ANY(ARRAY[$1, $2]::bigint[]) AND intent_in IS NOT NULL AND value ~ '^[0-9]+$' ORDER BY id DESC LIMIT $3) l JOIN mench.intents i ON i.id = l.intent_in GROUP BY i.creator, l.intent_in`, [N(f.input.id), N(f.output.id), ALLOWS.lately * 2])
      .then(rows => { lately$.by = route.took(rows.map(r => ({ ...r, model: N(r.model) }))); }, e => log('[ai] what the last answers took could not be read: ' + (e && e.name))).finally(() => { lately$.at = Date.now(); lately$.now = null; });
    if (!lately$.at) await lately$.now; return lately$.by;
  }
  // a version's list price as the rules read it, with what its answers take: looked up at most every five minutes (an answer is costed at the price of that moment, priceOf)
  const listed = new Map();
  async function listPrice(f, id) {
    const had = listed.get(id); if (had && Date.now() - had.at < 300000) return had.p;
    const p = await priceOf(f, id), usd = f.usd ? N(f.usd.id) : 0, out = p && p.input !== undefined && p.output !== undefined && p.currency === usd ? { input: p.input, output: p.output, per: await perToken(f, id), ...(await tookLately(f)).get(N(id)) } : null;
    if (listed.size > 2000) listed.clear();
    listed.set(id, { at: Date.now(), p: out });
    return out;
  }
  // Every model a member's keys can answer with: for each AI app they connected, the versions the ledger lists that the
  // key can use, each with its price and score. An app that refused a moment ago (its credit, its key) is left out
  // until that clears; `skip`: apps left out besides.
  // `shared`: the connections shared with a space the intent names (sharedFor): each stands in place of the member's own for its app
  async function candidates(me, f, skip = new Set(), shared = null, ask = true) {
    const all = await apps(), by = await ratings(), out = [], boxed = await sandboxOf();
    const conns = shared && shared.size ? [...shared.values(), ...(await connections(q, me)).filter(c => !shared.has(c.app))] : await connections(q, me);
    // the limits the member set on one app or one model (AI Settings): one past its limit is not among those chosen from. A key shared with them answers under its space's budgets
    const stops = await stoppedFor(me), lim = await limitsOf(me), each = lim.apps.size || lim.models.size ? await paidEach(me, f) : null, past = (map, spent, id) => !!(each && id && map.get(id) && (spent.get(id) || 0) >= map.get(id));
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
        out.push({ id: app.id + ':' + v.model, app: app.id, the: app, stopped: !c.shared && !!misses.among(stops, app.id, v.model), h: { key: c.key, model: v.model, conn: c.id, ...(c.shared ? { shared: c.shared } : {}) }, name: v.name || v.model, price: v.id ? await listPrice(f, v.id) : null,
          score: v.handle && by.has(v.handle.toLowerCase()) ? by.get(v.handle.toLowerCase()) : app.service.open ? await sameModel(all, by, v.model) : null, video: !!app.service.video, draws: !!app.service.draws, films: !!app.service.films, web: !!app.service.web, code: !!app.service.code && boxed.has(app.id) });
    }
    return out.some(x => !x.stopped) ? out.filter(x => !x.stopped) : out;      // one that has stopped answering is chosen only where there is no other (misses.js)
  }
  // What the rules are told of an intent: its words as they read, what it and its tree show, the tree it starts, the thread
  // it answers, and whether it acts through a connection. { w: { weight, why }, need, est, tree }
  // `extra`: the characters of what the intent brings of its entities (context.js). They are part of what is sent, so they count
  // toward what the answer is taken to cost; how heavy the intent is, is the intent's own.
  // `asks`: what the intent asks of the model that answers it, said by the AI commands it references (askedBy). No word of
  // the intent is read for it.
  function shapeOf(me, text, { tree = null, files = [], thread = 0, through = false, extra = 0, asks = {} }) {
    const videos = files.filter(x => x.kind === 'video').length, chars = String(text).length + (tree ? tree.text.length : 0);
    const w = route.weigh({ text, chars, files: files.length, videos, tree: tree ? tree.intents : 0, thread, acts: through, deep: !!asks.deep, quick: !!asks.quick });
    if ((w.why === 'deep' || w.why === 'quick') && asks.names && asks.names[w.why]) w.by = asks.names[w.why];      // the command, by the name the ledger gives it today
    return { w, need: route.needs(asks, { videos }), est: route.estimate(w.weight, chars + (N(extra) || 0), files.length), tree: tree ? tree.intents : 0 };
  }
  // What an intent that references @AIReview or @AIConsensus is told before its own words (apps/7694832.js): '' where it asks for
  // neither, or where there is nothing to review or to weigh (it is then answered as any intent is). A review is of the
  // answer the intent replies to; a consensus is of the answers given to the intent it replies to, or to the intent that one answered.
  // Only answers written for this member are read, each as they may read it. A reply to one idea of an answer is about that answer.
  async function arenaTold(me, p, them, told = []) {
    const asks = await askedBy(p.id); if (!asks.review && !asks.consensus) return '';
    const forMe = `EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = b.id AND k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2))`;
    const over = await talk.up(p.id, 4), at = over[1] && over[1].how === 'holds' ? 1 : 0, ids = [over[at], over[at + 1]].filter(Boolean).map(r => r.id);
    const near = ids.length ? await q(`SELECT b.id, b.hashtag, u.handle, ${forMe} AS answer FROM mench.intents b JOIN mench.entities u ON u.id = b.creator WHERE b.id = ANY($3::bigint[])`, [me.id, ASKS, ids]) : [], up = near.find(r => N(r.id) === ids[0]);
    if (!up) return '';
    if (asks.consensus) {
      const asked = (up.answer && near.find(r => N(r.id) === ids[1])) || up;
      const rows = await q(`SELECT b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.links r JOIN mench.intents b ON b.id = r.intent_in JOIN mench.entities u ON u.id = b.creator
        WHERE r.intent_out = $3 AND r.type = $4 AND r.entity_in IS NULL AND r.entity_out IS NULL AND ${forMe} AND b.id <> $5 ORDER BY b.id LIMIT $6`, [me.id, ASKS, asked.id, REPLY, p.id, arenaRules.MOST.answers]), may = await readers.tells(them, rows.map(r => r.id)), list = []; told.push(...may);
      for (const r of rows) if (may.has(N(r.id))) { const words = await readAs(r, me); if (words !== null) list.push({ hashtag: r.hashtag, by: r.handle, text: arenaRules.wordsOf(words) }); }
      if (list.length >= 2) return arenaRules.consensusText(asked.hashtag, list);
    }
    return asks.review && up.answer ? arenaRules.reviewText({ hashtag: up.hashtag, by: up.handle }) : '';
  }
  // What these intents ask of the model that answers them: the AI commands they reference (harness.js ASKS), each by what
  // apps/5705432.js is told of it. { deep, quick, web, draws, films, names: { deep: 'Deep Thinking', ... } }. A part of a team
  // and a step of a workflow are asked what their own intent references and what the intent above them does.
  async function askedBy(...intents) {
    const ids = [...new Set(intents.map(x => N(x)).filter(Boolean))], cmds = ids.length ? (await apps()).filter(a => a.command) : [];
    return commands.read(cmds, cmds.length ? await refsIn(ids, cmds.map(a => a.id)) : []);
  }
  // What the model that answers is told because of the commands an intent references: each says what the skill that references
  // it says (skills.js, about), with the value the intent gives it. A command with no such skill is told nothing. `app`: the
  // app that answers, since what it can do decides part of what it is told
  const askedSays = (asked, app, me, { web = !!(app.service && app.service.web) } = {}) => (asked.all || []).map(c => ({ id: c.id, handle: c.handle, name: c.name, says: skill.about(c.id, { value: c.born === 'videolength' ? asked.seconds || '' : c.value, member: me.handle,
    pictures: app.service && app.service.draws ? 1 : '', videos: app.service && app.service.films ? 1 : '', web: web ? 1 : '' }) })).filter(x => x.says);
  const askedRule = (list, me) => (list.length ? skill('AnswerTheWayANoteAsks', { member: me.handle, asks: list.map(x => ({ name: x.name, says: x.says })) }) : '');
  // the answers whose ideas these intents reply to: an agent, say, is named on the answer and not on each of its ideas
  const wholesOf = async (intents, from = false) => { const out = []; for (const id of intents) { const over = await talk.up(id, 2 + standard.MOST.deep).catch(() => []); let i = from ? 0 : 1; while (over[i + 1] && over[i + 1].how === 'holds') i++; const r = over[i]; if (r && r.how === 'holds') out.push(r.id); } return out; };
  // Whether an intent is a skill, what a model is told: whatever it references is what it is about, so it asks nobody
  const contextKinds = async () => [N((await idsOf(q, ['skill'])).skill)].filter(Boolean);
  // an entity by the handle it was born with, as it is called today
  const bornAs = async h => { const id = (await idsOf(q, [h]))[h], [u] = id ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.entities WHERE id = $1`, [id]) : []; return u ? { ...u, id: N(u.id) } : null; };
  const tellsAI = async refs => { const kinds = await contextKinds(); return (refs || []).some(id => kinds.includes(N(id))); };
  // What an intent brings of the entities it references (context.js), and its member's connections in a line each: read once for the choosing
  // and for every model one intent asks, kept twenty seconds. What holds a word its member never sends is left out (guard.js)
  const toldMemo = new Map(), NOTHING = { text: '', ids: [], told: [], entities: [], intents: 0, chars: 0, line: null };
  function toldFor(me, p, text, g, { agent = null, also = [], over = [], pays = me.id } = {}) {      // agent: the custom agent that answers; also: the other intents the answer is told; over: those above it in the conversation; pays: whose key pays, who reads it too
    const k = [me.id, p.id, agent ? agent.id : 0, pays].join(':'), had = toldMemo.get(k); if (had && Date.now() - had.at < 20000) return had.told;
    const told = (async () => {
      const never = g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null, them = await readers.everyone({ id: p.id, also: [pays] });
      const got = await context.of({ me, p, text, them, also, over, agent, depth: (await harnessOf(me, p.id)).depth, skip: never }), line = await lineFor(me, { them, spaces: await spacesFor(me, p.id), agent, never });
      return { ...got, line, chars: got.chars + (line ? line.chars : 0) };
    })().catch(e => { log('[ai] what #' + p.hashtag + ' brings with it could not be read: ' + String(e && e.message).slice(0, 160)); return NOTHING; });
    if (toldMemo.size > 500) toldMemo.clear();
    toldMemo.set(k, { at: Date.now(), told }); return told;
  }
  // the connections its member made, a line each, as an answer read by `them` is told them (connectionsLine)
  async function lineFor(me, { them, spaces, agent = null, never = null }) {
    const line = await connectionsLine({ me, spaces, alone: !them.open && them.who.length === 1 && them.who[0] === N(me.id), among: agent ? await agents.usesOf(agent) : null }).catch(e => { log('[connections] a line could not be made: ' + String(e && e.message).slice(0, 160)); return null; });
    return line && line.text && !(never && never(line.text)) ? line : null;
  }

  // The kinds an answer is made in (answer.js, things.js), as the ledger lists them: { ideas, entities }
  const kindsNow = async () => ({ ideas: await standard.kindsOf(q), entities: things ? (await things.kinds()).filter(k => !k.hand) : [] });
  // The protocol, as the AI is told it: live from the ledger's own names for each kind of link, of intent and of entity.
  function rules(app, model, me, m, kinds, seconds = 0) {     // seconds: how long the intent asks a video to be (@VideoLength)
    const kind = id => { const x = m.of(id); return x ? x.name + (x.about ? ': ' + x.about : '') : ''; };
    const link = id => m.mark(id) + 'name   ' + kind(id);
    return skill('AnswerInEntitiesAndIntents', { ai: app.name, model, member: me.handle, kinds: standard.kindsSay(kinds.ideas), 'entity kinds': standard.kindsSay(kinds.entities), 'most ideas': standard.MOST.ideas, 'most entities': standard.MOST.entities, 'most references': MEDIA.refs, mention: link(AI_LINKS[0]), reply: link(REPLY), opposing: link(AI_LINKS[3]), next: link(NEXT),
      pictures: app.service.draws ? MEDIA.pictures : '', videos: app.service.films ? MEDIA.videos : '', 'least seconds': seconds || SECONDS.least, 'most seconds': seconds || SECONDS.most, 'usual seconds': seconds || SECONDS.usual });
  }

  // An agent's notebook, where everybody who reads the answer may read each closed intent something in it came from. Otherwise it is neither told nor written
  const notebookFor = async (p, me, agent, pays) => { const n = await agents.notebookOf(me, agent).catch(() => null); return n && await allMay(p, { beside: n.from, pays }) ? n : null; };
  // The whole tree an intent starts, however deep: what its writer means is in the whole of it (context.js). What an AI is shown, its answer may
  // tell, so an intent that not everybody who reads the answer may read (`them`: readers.js) is named by its hashtag alone
  const treeOf = (me, p, them) => context.tree(me, p, them), TREE = require('./context').MOST;

  // One answer. `tree`: the tree the intent starts, where it was read already. `via`: what the harness decided for this
  // answer (@Auto's reason, a budget that is spent) and may still decide (whether another app answers when this one cannot).
  // What an answer is taken to cost counts against its member's budgets while it is being written.
  // The answers under way: each from the moment it is asked for until it is written or given up. A deploy stops the old
  // server while some may still be with their makers: the server waits for them (server.js, SIGTERM), and one that is
  // still not back when it must go is noted at its intent (cutShort), so its writer sees which of those asked is missing.
  const underWay = new Set();
  // Answers take turns (harness.turns). An intent asked of every version has some forty answers at once. Six of them at a time
  // read what they are told (the intent's tree, their member's context, the files), and the intents they write are written two at
  // a time, through connections kept for that (server.js), so the pages keep theirs. Nothing is held while a model answers:
  // the turn to read is given back before it is asked. An answer in line is under way like any other, so a server asked to
  // stop waits for it or notes it (cutShort).
  // (what a restart leaves at the intent of an answer it cut off, and which answer gets what: CUT and cutKind, above the module)
  const reading = harness.turns(() => ALLOWS.readers), writing = harness.turns(() => ALLOWS.writers);
  const wpool = writePool || pool, wq = writePool && writePool !== pool ? async (sql, args) => (await writePool.query(sql, args)).rows : q;
  const turnsNow = () => ({ reading: { busy: reading.busy(), waiting: reading.waiting(), longest: reading.longest() }, writing: { busy: writing.busy(), waiting: writing.waiting(), longest: writing.longest() } });
  // Nothing is both written and noted: an answer noted here is asked again, so one that came back while its intent was being
  // written would be answered twice. From the moment a server begins to intent, no answer writes an intent (writeOne); an intent
  // being written at that moment is let through first, a second and a half at the most; and an answer whose own intent is on
  // the ledger (air.written) stands, whatever of its bookkeeping the stop cuts.
  const halt = { at: 0, writing: 0 };
  const cutShort = async ({ loops = [] } = {}) => {      // loops: the intents of the loops whose run this stop cut off (server.js)
    halt.at = Date.now();
    for (let i = 0; i < 30 && halt.writing > 0; i++) await new Promise(r => setTimeout(r, 50));
    const seen = new Set(), left = [...underWay].filter(a => { if (a.job || (a.air && a.air.written)) return false;      // (a step of a job is asked again by whoever goes on with it: job.js)
      const k = a.intent.id + ':' + a.app.id + ':' + a.model; if (seen.has(k)) return false; seen.add(k); return true; });
    const rerun = new Set(loops.map(N));
    await Promise.all(left.map(a => failedAt(a.site, a.me, a.intent.id, a.app.id, a.model, cutKind(a, rerun))));
    return left.length;
  };
  async function answer(site, me, p, app, h, opts) {
    const via = (opts && opts.via) || {};
    const air = { cost: 0, ids: [me.id] }, mine = { site, me, intent: p, app, model: h.model, air, at: Date.now(), once: !!via.again, fell: !!via.fell, check: !!via.check, job: via.job || 0, plain: !(via.check || via.rank || via.flow || via.team || via.teamSaid || via.batch || via.got || via.fell || via.tried || me.viaKey) };      // (an intent written through a key is its program's to send again)
    underWay.add(mine);
    // the member's own wait between an intent and its answer (@AIResponseDelay): 5, 10 or 30 seconds, or none. Once for an
    // intent: an app that stands in for one that could not answer, the further parts of a team or a workflow, and an answer
    // asked again after a restart do not wait again
    if (!via.fell && !via.tried && !via.flow && !via.team && !via.teamSaid && !via.again) { const set = await harnessOf(me, p.id).catch(() => null); if (set && set.delay > 0) await new Promise(r => setTimeout(r, Math.min(30, set.delay) * 1000)); }
    air.read = await reading.take();      // its turn to read what it is told: given back in answerNow before its model is asked, or here where it ends sooner
    try { return await answerNow(site, me, p, app, h, opts, air); }
    // an answer that could not be prepared or written (the ledger was busy, say) is noted at its intent as one its maker
    // did not give is, so its writer sees which of those asked is missing; what the member is told otherwise is its own intent
    catch (e) { if (!(e instanceof Say)) await failedAt(site, me, p.id, app.id, h.model, 'error'); throw e; }
    finally { air.read(); underWay.delete(mine); for (const id of air.ids) { if (air.cost) { const left = (flying.get(id) || 0) - air.cost; if (left > 1e-9) flying.set(id, left); else flying.delete(id); } for (const k of [...paid.keys()]) if (k === id || String(k).startsWith(id + ':')) paid.delete(k); } }
  }
  /* Asked again after a restart. A deploy stops the old server; an answer still with its maker after the
     22 seconds it waits is noted at its intent (cutShort). Until now that intent was all: the answer was never asked again, and
     main is pushed to dozens of times a day. Now an intent that ends in `again` is taken up by the server that follows, within the
     minute (server.js, the background job @JobAnswersAgain): the intent is taken back and the answer is asked once more, with its
     member's own key, as the intent asks it today. Asked once: cut off a second time, it is noted as `restart` and left. An
     answer a loop asked for is asked again too, where the loop's run had ended: `againloop` (a run that was itself cut off is
     made again whole by the loop clock, and asks its answers then). No email is sent a second time. */
  // the answers to ask again, one run for a member and an intent: { member, site, intent, hashtag, loop, asks: [{ link, app, model, late }] }
  // (loop: a loop's run asked for them. A loop's intent published by hand is answered as any intent is, so one intent can have a run of each)
  async function cutRuns() {
    const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!type) return [];
    const rows = await q(`SELECT l.id, l.entity_in AS member, l.intent_out AS intent, l.num AS app, l.value, c.domain, c.time, p.hashtag FROM mench.links l JOIN mench.chains c ON c.id = l.id JOIN mench.intents p ON p.id = l.intent_out
      WHERE l.type = $1 AND (l.value LIKE $2 OR l.value LIKE $3) AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_in IS NULL ORDER BY l.id LIMIT 400`, [type, '% ' + CUT.again, '% ' + CUT.loop]);
    return cutGroups(rows);
  }
  // One run of them. Each intent is taken back first, so nothing is asked twice whatever happens next. Then what was cut off
  // is asked once more (wakeApps, `again`). One that came too late, or that the intent no longer asks (its app is no longer
  // connected, its key no longer has the model, a budget is spent meanwhile), is noted as a restart left it: `restart`.
  // A loop's answers are asked as its run asked them: `me` is the loop's writer as that run made it (server.js, answersDue).
  // leave: nothing of this run is asked (its loop is paused or is no longer a loop): each is noted as a restart left it.
  async function askAgain(site, me, run, { leave = '' } = {}) {
    for (const link of [...run.asks.map(a => a.link), ...(run.twice || [])]) await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, link]);
    const now = leave ? [] : run.asks.filter(a => !a.late);
    let taken = new Set(), went = 0;
    if (now.length) try { const out = await wakeApps(site, me, { id: run.intent, hashtag: run.hashtag }, { again: now.map(a => ({ app: a.app, model: a.model })) }); taken = new Set(out.again || []); went = out.went || 0; }
      catch (e) { log('[ai] the answers to #' + run.hashtag + ' that a restart cut off were not asked again: ' + String(e && e.message || e).slice(0, 160)); }
    const left = run.asks.filter(a => !taken.has(a.app + ':' + cutModel(a.model))), not = run.asks.length - went;
    for (const a of left) await failedAt(site, me, run.intent, a.app, a.model, CUT.over);
    log('[ai] #' + run.hashtag + ', cut off by a restart: ' + (went ? went + (went === 1 ? ' answer is' : ' answers are') + ' asked again' : 'nothing is asked again')
      + (not ? '; ' + not + (not === 1 ? ' is' : ' are') + ' left as not answered' + (leave ? ' (' + leave + ')' : now.length < run.asks.length ? ' (noted more than half an hour ago)' : '') : '') + ', for member ' + me.id);
    return { asked: went, left: not };
  }
  // A job (job.js): work a model plans, its member says yes to, and it does step by step
  const jobs$ = require('./job'), job = jobs$({ q, pub, Say, Refuse, idsOf, add, claims, tell, ASKS, fields, marks, write: work => write(work), log: line => log('[ai] ' + line), answer: (...a) => answer(...a), answeredFor: (...a) => answeredFor(...a), apps: () => apps(), writersOf: (...a) => writersOf(...a), titleOf: (...a) => titleOf(...a),
    keepOf: (...a) => keepOf(...a), openBody: (...a) => openBody(...a), harnessOf: (...a) => harnessOf(...a), wordsOf: arenaRules.wordsOf, agentFor: (me, plan) => agents.asked(me, 0, [], [plan]).catch(() => null), halted: () => !!halt.at,
    heldFor: async (me, app, intent, model) => { const h = (await sharedFor(me, await spacesFor(me, intent))).get(app.id) || await held(q, me, app.id); return h ? { key: h.key, model, conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) } : null; } });
  const keyOf = a => a.app.id + ':' + a.model + ':' + a.at;      // one answer under way
  // Whoever asked is told what came of it on the phone or computer they chose (apps/3898351.phone.js): not where they read along at that moment, nor of each part of a run they set off. What waits for
  // their yes is told of a loop's answer too
  const hears = (me, p, via, air, { waits = false, ...what }) => { if (!tell || me.viaKey || (!waits && (me.viaLoop || via.flow || via.team || via.teamSaid || (via.rank && via.rank.step !== 'sum'))) || Date.now() - (air.looked || 0) < 5000) return;
    Promise.resolve().then(() => tell(me, { tag: (waits ? 'w' : 'i') + p.id, ...what })).catch(e => log('[ai] member ' + me.id + ' was not told of an answer on their phone: ' + String(e && e.message).slice(0, 160))); };
  // The answers to an intent that are being written at this moment, as far as each has come, for whoever asked for them and nobody else: [{ key, secs, title, text, ideas } or { key, secs, held }].
  // Read from memory alone: an open page asks every second
  function writingOf(me, id) {
    const now = []; if (me && me.id && !me.viaKey) for (const a of underWay) { if (a.me.id !== me.id || (N(a.intent.id) !== N(id) && !job.places(a.job).includes(N(id))) || (a.air && a.air.written)) continue;
      if (a.air) a.air.looked = Date.now();      // they read along
      now.push({ key: keyOf(a), secs: Math.round((Date.now() - a.at) / 1000), ...((a.air && a.air.said && a.air.shows && a.air.shows()) || {}) }); }
    return { now, ...(me && me.id && !me.viaKey && job.reads(me, id) ? { job: true } : {}) };      // job: one is under way there, so there is more to come
  }
  /* What stands at an intent for whoever wrote it, said under it on its page:
       coming   the answers on their way: { handle, name, cover, model, since, fell: does it answer in the place of one that could not }
       lost     the AIs asked in the last week that did not answer, and why: a kind of trouble, or the rule of their member's
                own that stopped it, as failedAt intents it. Not said any more once that app has answered, or another in its place.
                `again`: can it be asked again by hand? One a restart cut off is asked again by itself (askAgain), and not while
                another answers in its place
       waits    it asks so many models that its writer says yes to the price first: { models, cost, at }
       halves   the answers that broke off and wait for its reader's word: [{ id, hashtag, name, here: this is its own page }]
       jobs     the plans of a job, and how each stands (job.js) */
  const standingAt = async (me, id, site = home()) => (await standingOn(me, [id], site)).get(N(id));
  // the same for several intents at once: Map(intent → what stands there), each that has something
  async function standingOn(me, ids, site = home(), { plans = true } = {}) {
    const out = new Map(), want = [...new Set((ids || []).map(N))].filter(Boolean); if (!me || !me.id || me.viaKey || !want.length) return out;
    const all = await apps(), face = async (appId, model) => { const a = all.find(x => x.id === N(appId)); return a ? { app: a.id, handle: a.handle, name: a.service && model && model !== '-' ? await titleOf(a, model).catch(() => a.name) : a.name, cover: a.cover || '', model } : null; };
    const asks = new Map(want.map(id => [id, []])), jobs = plans ? await job.atIntents(me, want) : new Map();
    for (const a of underWay) if (a.me.id === me.id && !(a.air && a.air.written)) for (const id of new Set([N(a.intent.id), ...job.places(a.job)].filter(x => asks.has(x)))) { const f = await face(a.app.id, a.model); if (f) asks.get(id).push({ ...f, key: keyOf(a), since: a.at, fell: !!a.fell, check: a.check || undefined }); }
    const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed], missed = type ? await q(`SELECT l.id, l.intent_out AS intent, l.num AS app, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = $1 AND l.entity_in = $2 AND l.intent_out = ANY($3::bigint[]) AND l.intent_in IS NULL AND l.entity_out IS NULL AND c.time > $4 ORDER BY l.id DESC LIMIT 600`, [type, me.id, want, new Date(Date.now() - ALLOWS.lost)]) : [];
    const f = missed.length ? await fields() : null, came$ = missed.length ? await q(`SELECT a.id, a.creator, r.intent_out AS intent, EXISTS (SELECT 1 FROM mench.links s WHERE s.intent_in = a.id AND s.entity_in = $5 AND s.entity_out IS NULL AND s.intent_out IS NULL) AS stands FROM mench.links r JOIN mench.intents a ON a.id = r.intent_in
        WHERE r.intent_out = ANY($1::bigint[]) AND r.type = $2 AND r.entity_in IS NULL AND r.entity_out IS NULL AND a.id > $6 AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = a.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($4))`, [[...new Set(missed.map(r => N(r.intent)))], REPLY, me.id, ASKS, f.fell ? N(f.fell.id) : 0, N(missed[missed.length - 1].id)]) : [];
    const by = new Map((came$.length ? await writersOf([...new Set(came$.map(a => N(a.creator)))], all) : []).map(w => [w.id, w])), kindOf = async (appId, model) => { const a = all.find(x => x.id === N(appId)); if (a && model && model !== '-') for (const kind of ['image', 'video']) if ((await listedOn(a, kind)).some(v => cutModel(v.model) === model)) return kind; return 'chat'; };
    const came = (a, appId, kind) => a.stands || (by.has(N(a.creator)) ? by.get(N(a.creator)).app === appId && by.get(N(a.creator)).kind === kind : N(a.creator) === appId);
    // the answers that broke off and wait for its reader's word, at the intent they answer and on their own page
    const half = await bornAs('halfanswer'), broke = half ? await q(`SELECT a.id, a.hashtag, x.at, coalesce(nullif(u.name, ''), u.handle) AS name, (SELECT c.time FROM mench.chains c WHERE c.id = a.id) AS time FROM (SELECT unnest($1::bigint[]) AS id, unnest($1::bigint[]) AS at UNION SELECT r.intent_in, r.intent_out FROM mench.links r WHERE r.intent_out = ANY($1::bigint[]) AND r.type = $2 AND r.entity_in IS NULL AND r.entity_out IS NULL) x
      JOIN mench.intents a ON a.id = x.id JOIN mench.entities u ON u.id = a.creator WHERE a.body IS NOT NULL AND EXISTS (SELECT 1 FROM mench.links h WHERE h.intent_in = a.id AND h.entity_in = $3 AND h.entity_out IS NULL AND h.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = a.id AND k.entity_in = $4 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($5)) ORDER BY a.id LIMIT 60`, [want, REPLY, half.id, me.id, ASKS]) : [];
    for (const id of want) {
      const rows = missed.filter(r => N(r.intent) === id).slice(0, 60), after = came$.filter(a => N(a.intent) === id), lost = [], coming = stillComing(asks.get(id), rows);
      for (const r of rows) { const { model, why } = harness.stopRead(r.value); if (why === WAITS) continue;
        const kind = await kindOf(r.app, model);
        if (lost.some(x => x.app === N(r.app) && x.model === model) || coming.some(x => x.app === N(r.app)) || after.some(a => N(a.id) > N(r.id) && came(a, N(r.app), kind))) continue;
        const a = await face(r.app, model); if (a) lost.push({ ...a, why, at: r.time, again: why !== CUT.again && why !== CUT.loop && !coming.some(x => x.fell) }); }
      // what waits for its writer's yes: how many it asks, and what that is taken to cost, reckoned as it was before it was published
      const wait = rows.find(r => harness.stopRead(r.value).why === WAITS), [p] = wait ? await q(`SELECT body FROM mench.intents WHERE id = $1 AND creator = $2`, [id, me.id]) : [];
      const read = p ? await openBody({ id, body: p.body }, me) : null, pre = read ? await previewDraft(site, me, { text: pub.named(String(read), await pub.lookup(q, [read], [])) }).catch(() => null) : null;
      const waits = wait ? { models: N(harness.stopRead(wait.value).model), cost: pre ? pre.asks.reduce((t, x) => t + (x.stop ? 0 : N(x.cost) || 0), 0) : 0, at: wait.time } : undefined, list = broke.filter(x => N(x.at) === id);
      const halves = list.length ? list.map(x => ({ id: N(x.id), hashtag: x.hashtag, name: x.name, at: new Date(x.time).getTime(), here: N(x.id) === id || undefined })) : undefined;
      const its = (jobs.get(id) || []), left = lost.filter(x => !job.isIts(its, x));      // (what a job was to end with is said by the job)
      if (coming.length || left.length || waits || halves || its.length) out.set(id, { coming, lost: left, waits, halves, jobs: its.length ? its.map(job.shown) : undefined });
    }
    return out;
  }
  /* What AI models do for a member, for At Work (apps/3898351.work.js): { now, waits, failed, done }, each a line { kind, intent: the one that asked, name: the model, at } and what its
     kind needs: the answers on their way or at a maker's batch service, those that wait for the member's word, those that did not come and those that came lately */
  async function workOf(me, { failed = 7 * 86400000, done = 86400000 } = {}) {
    const out = { now: [], waits: [], failed: [], done: [] }, type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed], half = await bornAs('halfanswer'), all = await apps();
    const since = async ms => N(((await q(`SELECT id FROM mench.chains WHERE time > $1 ORDER BY time LIMIT 1`, [new Date(Date.now() - ms)]))[0] || {}).id || 0), [week, day] = await Promise.all([since(failed), since(done)]);
    const missed = type && week ? await q(`SELECT l.intent_out AS intent, max(l.id) AS id FROM mench.links l WHERE l.type = $1 AND l.entity_in = $2 AND l.intent_in IS NULL AND l.entity_out IS NULL AND l.intent_out IS NOT NULL AND l.id >= $3 GROUP BY 1 ORDER BY 2 DESC LIMIT 40`, [type, me.id, week]) : [];
    const broke = half ? await q(`SELECT DISTINCT r.intent_out AS intent FROM mench.links h JOIN mench.links r ON r.intent_in = h.intent_in AND r.type = $2 AND r.intent_out IS NOT NULL AND r.entity_in IS NULL AND r.entity_out IS NULL
      WHERE h.entity_in = $1 AND h.entity_out IS NULL AND h.intent_out IS NULL AND h.intent_in IS NOT NULL LIMIT 200`, [half.id, REPLY]) : [];      // (of whoever they are for: `standingOn` asks whose each is)
    for (const [to, lines] of Object.entries(await job.work(me))) out[to].push(...lines);
    const ofJobs = await job.stepsAmong(missed.map(r => N(r.intent)));      // (what did not come of a job is said by the job)
    for (const [intent, s] of await standingOn(me, [...[...underWay].filter(a => a.me.id === me.id && !a.job).map(a => N(a.intent.id)), ...missed.map(r => N(r.intent)).filter(i => !ofJobs.has(i)), ...broke.map(r => N(r.intent))], home(), { plans: missed.length > 0 })) {
      for (const x of s.coming) out.now.push({ kind: x.check ? 'check' : 'answer', intent, name: x.name, at: x.since });
      for (const x of s.lost) out.failed.push({ kind: 'answer', intent, name: x.name, at: new Date(x.at).getTime(), why: x.why, again: x.again || undefined });
      if (s.waits) out.waits.push({ kind: 'price', intent, models: s.waits.models, cost: s.waits.cost, at: new Date(s.waits.at).getTime() });
      for (const x of s.halves || []) out.waits.push({ kind: 'half', intent, answer: x.id, name: x.name, at: x.at });
    }
    for (const r of await batchRuns()) if (r.member === me.id) { const a = all.find(x => x.id === r.app); out.now.push({ kind: 'batch', intent: r.intent, name: a ? await titleOf(a, r.model).catch(() => a.name) : '', at: r.since }); }
    if (day) for (const r of await q(`SELECT DISTINCT ON (a.id) a.id, a.hashtag, r.intent_out AS intent, coalesce(nullif(u.name, ''), u.handle) AS name, c.time FROM mench.links k JOIN mench.intents a ON a.id = k.intent_in JOIN mench.entities u ON u.id = a.creator JOIN mench.chains c ON c.id = a.id
        JOIN mench.links r ON r.intent_in = a.id AND r.type = $4 AND r.intent_out IS NOT NULL AND r.entity_in IS NULL AND r.entity_out IS NULL
      WHERE k.id >= $3 AND k.entity_in = $1 AND k.value = ANY($2) AND k.entity_out IS NULL AND k.intent_out IS NULL AND a.id >= $3 AND NOT EXISTS (SELECT 1 FROM mench.links h WHERE h.intent_in = a.id AND h.entity_in = ANY($5::bigint[]) AND h.entity_out IS NULL AND h.intent_out IS NULL) ORDER BY a.id DESC, r.id LIMIT 60`, [me.id, ASKS, day, REPLY, [half && half.id, (await idsOf(q, [jobs$.BORN.job]))[jobs$.BORN.job]].filter(Boolean)]))      // (one that broke off waits; the plan, the steps and the end of a job are said by the job)
      out.done.push({ kind: 'answer', intent: N(r.intent), answer: N(r.id), name: r.name, at: new Date(r.time).getTime() });
    return out;
  }
  /* An answer that broke off and did not go on is written for whoever asked alone (@HalfAnswer), and they say what becomes of it. Published, it is read by whoever reads the intent
     it answers, and says that it is not whole. Dropped, it is taken back with every idea written with it, and stands at that intent as one that did not come, with what it took. */
  async function settleHalf(site, me, tag, keep) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const half = await bornAs('halfanswer'), cut = await bornAs('answercutshort'), m = await marks(), none = () => new Say(Sx('SayThatAnswerDoesNotWaitForYourWordAnyMore', "That answer does not wait for your word any more"));
    const [p] = half && cut ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, p.version FROM mench.intents p WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL
      AND EXISTS (SELECT 1 FROM mench.links h WHERE h.intent_in = p.id AND h.entity_in = $2 AND h.entity_out IS NULL AND h.intent_out IS NULL)`, [String(tag || '').replace(/^#/, ''), half.id]) : [];
    if (!p || !(await answeredFor(me, [N(p.id)])).has(N(p.id))) throw none();
    const [r] = await q(`SELECT l.intent_out AS id FROM mench.links l WHERE l.intent_in = $1 AND l.type = $2 AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL ORDER BY l.id LIMIT 1`, [p.id, REPLY]), asked = r ? N(r.id) : 0;
    const all = [p];      // with every idea written with it: what it leads to, by the same model, written after the question and before the answer
    for (const x of all) for (const k of await q(`SELECT i.id, i.hashtag, i.body, i.creator, i.version FROM mench.links l JOIN mench.intents i ON i.id = l.intent_out WHERE l.intent_in = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND i.body IS NOT NULL
      AND i.creator = $3 AND i.id < $4 AND i.id > $5`, [x.id, NEXT, p.creator, p.id, asked])) if (!all.some(y => N(y.id) === N(k.id))) all.push(k);
    if (keep) {
      const now = asked ? await keepOf(asked, m) : null, grant = m.mark(GRANT), alone = m.mark(ID.INCLUDES_ANY) + me.handle; if (!now) throw none();
      const said = l => (l.trim() === alone ? now : !now.length && l.startsWith(grant) && [...ASKS, PAID].some(a => l.endsWith(' ' + a)) ? [m.mark(AI_LINKS[0]) + l.slice(grant.length)] : l.startsWith('@' + half.handle + ' ') ? ['@' + cut.handle + ' ' + Sx('SayItBrokeOffBeforeItsEndThisIsAsFarAsItGoes8hls', "it broke off before its end: this is as far as it goes")] : [l]);
      const words = []; for (const x of all) { const body = await openBody(x, me); if (body === null || body === undefined) throw none(); words.push(pub.named(String(body), await pub.lookup(q, [String(body)], [])).split('\n').flatMap(said).join('\n')); }
      await write(async run => { for (const [i, x] of all.entries()) await pub.writeOne(run, { site, me: { id: me.id, admin: true }, text: words[i], edit: x.id, trusted: true }); });
      return { ok: true, intent: p.hashtag };
    }
    const f = await fields(), usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, [w] = await writersOf([N(p.creator)], await apps()), of = id => (id ? N((took.find(t => N(t.entity_in) === N(id)) || {}).value || 0) : 0);
    const took = await q(`SELECT entity_in, value FROM mench.links WHERE intent_in = $1 AND entity_in = ANY($2::bigint[]) AND entity_out IS NULL AND intent_out IS NULL`, [p.id, [f.input, f.output, usd].filter(Boolean).map(x => N(x.id))]);
    await write(async run => { for (const x of all.reverse()) { for (const l of await run(`SELECT id FROM mench.links WHERE intent_in = $1 OR intent_out = $1`, [x.id])) await add(run, site, me.id, VOID, { voids: l.id }); await add(run, site, me.id, VOID, { voids: x.version }); } });
    if (asked && w) await failedAt(site, me, asked, w.app, w.was || w.model, 'short', { used: { input: of(f.input && f.input.id), output: of(f.output && f.output.id) }, cost: usd ? of(usd.id) : null });
    return { ok: true, to: asked ? ((await q(`SELECT hashtag FROM mench.intents WHERE id = $1`, [asked]))[0] || {}).hashtag : undefined };
  }
  /* Check This Answer (apps/7694832.js): one press of whoever an answer was written for has a model of another maker check it. It is shown the question and the whole
     answer as any model is, is told to look for what is wrong, and writes what it finds under the answer, for whoever reads that. Chosen by the rules @Auto goes by, among
     the models of theirs that can look things up, where there is one. { by: { name, handle }, cost: what it is taken to cost } */
  async function checkAnswer(site, me, tag) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const none = () => new Say(Sx('SayThatIsNotAnAnswerAnAIModelWroteForYou5t5c', "That is not an answer {an AI model} wrote for you")), all = await apps(), review = all.find(a => a.asks === 'review');
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator, u.handle AS by FROM mench.intents p JOIN mench.entities u ON u.id = p.creator WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL`, [String(tag || '').replace(/^#/, '')]);
    if (!p || !review || !(await answeredFor(me, [N(p.id)])).has(N(p.id))) throw none();
    const [w] = await writersOf([N(p.creator)], all); if (!w) throw none();
    if ([...underWay].some(a => a.check && a.me.id === me.id && N(a.intent.id) === N(p.id))) throw new Say(Sx('SayItIsBeingCheckedAlready', "It is being checked already"));
    p.body = await openBody(p, me); if (p.body === null) throw none();
    const maker = arenaRules.makerOf(all.find(a => a.id === w.app), w.was || w.model), set = await harnessOf(me), f = await fields(), b = await budgetOf(me, f, set); if (b.state === 'spent') throw new Say(await spentSays(b));
    const others = (await candidates(me, f)).filter(c => arenaRules.makerOf(c.the, c.h.model) !== maker);
    if (!others.length) throw new Say(Sx('SayNoneOfYourAIModelsIsOfAnotherMakerConnectOne6mzc', "None of your {AI models} is of another maker: connect one first, and it checks what this one says"));
    const m = await marks(), keep = await keepOf(p.id, m), them = await readers.everyone({ id: p.id }), tree = await treeOf(me, p, them); if (keep === null) throw none();
    const est = shapeOf(me, String(p.body), { tree, files: tree.files, thread: 1, through: false, extra: 4000, asks: {} }).est, r = route.choose(others, { policy: set.policy === 'picks' ? 'balanced' : set.policy, weight: 'heavy', need: { web: true }, est, cap: set.answer });
    if (!r) throw none(); if (!r.pick) throw new Say(harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || ''));
    if (!turnOf(me)()) throw new Say(manySays());
    answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { check: { handle: review.handle, by: p.by, maker }, fallback: set.fallback, policy: r.policy } }).catch(e => log('[ai] checking #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)));
    return { ok: true, by: { handle: r.pick.the.handle, name: r.pick.name }, cost: r.cost || undefined };
  }
  // The checks of an answer, as its reader may open them: [{ hashtag, title, by: { handle, name }, wrong: [{ says: the words of the answer, title, hashtag }] }]
  async function checksOf(me, id) {
    const all = await apps(), review = all.find(a => a.asks === 'review'); if (!review) return [];
    const rows = await q(`SELECT a.id, a.hashtag, a.body, a.creator, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.links r JOIN mench.intents a ON a.id = r.intent_in JOIN mench.entities u ON u.id = a.creator
      WHERE r.intent_out = $1 AND r.type = $2 AND r.entity_in IS NULL AND r.entity_out IS NULL AND a.body IS NOT NULL AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = a.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL) ORDER BY a.id DESC LIMIT 6`, [N(id), REPLY, review.id]); if (!rows.length) return [];
    const wrote = new Set((await writersOf(rows.map(r => N(r.creator)), all)).map(w => w.id)), out = [];
    for (const r of rows.filter(x => wrote.has(N(x.creator)))) { const words = await readAs(r, me).catch(() => null); if (words === null) continue;
      const ideas = await q(`SELECT i.id, i.hashtag, i.body, i.creator FROM mench.links l JOIN mench.intents i ON i.id = l.intent_out WHERE l.intent_in = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND i.body IS NOT NULL ORDER BY ${ledgerOrder.LEADS('l')} LIMIT 40`, [r.id, NEXT]), wrong = [];
      for (const i of ideas) { const t = await readAs(i, me).catch(() => null), says = t === null ? '' : arenaRules.quoteOf(t); if (t !== null) wrong.push({ says, title: String(t).split('\n')[0].slice(0, 200), hashtag: i.hashtag }); }
      out.push({ hashtag: r.hashtag, title: String(words).split('\n')[0].slice(0, 200), by: { handle: r.handle, name: r.name }, wrong }); }
    return out;
  }
  // Those that did not answer, asked once more by whoever wrote the intent: one question of theirs, as the intent asks it today
  async function askOnceMore(site, me, tag, sure) {      // sure: yes or no to what waits for one
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const [p] = await q(`SELECT id, hashtag, creator FROM mench.intents WHERE lower(hashtag) = lower($1)`, [String(tag || '').replace(/^#/, '')]);
    if (!p || N(p.creator) !== me.id) throw new Say(Sx('SayOnlyWhoWroteAnIntentAsksItsAIModelsAgain3yt0', "Only who wrote {an intent} asks its {AI models} again"));
    if (sure !== undefined) {
      const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed], rows = type ? await q(`SELECT id FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_out = $3 AND value LIKE $4`, [type, me.id, p.id, '% ' + WAITS]) : [];
      for (const r of rows) await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, r.id]);
      const out = sure === true && rows.length ? await wake(site, me, { id: N(p.id), hashtag: p.hashtag }, { sure: true }) : []; return { ok: true, asks: [...out], held: out.held || [], stopped: out.stopped || undefined };
    }
    const lost = ((await standingAt(me, p.id)) || { lost: [] }).lost.filter(x => x.again); if (!lost.length) return { ok: true, asks: [] };
    const out = await wakeApps(site, me, { id: N(p.id), hashtag: p.hashtag }, { again: lost.map(x => ({ app: x.app, model: x.model })), hand: true });
    return { ok: true, asks: [...out], held: out.held || [], stopped: out.stopped || undefined };
  }
  /* The conversation an intent is a reply in (conversation.js): what every answer is told of it, whoever answers.
       talkOver   the intents above an intent, as its writer may read them, kept twenty seconds: the choosing and each of the answers of one intent ask for the same
       talkTold   what of it this app is told: { whole (is all of it told as it was written), chars, text (its words, for a guardrail to read), intents, left, say(files) } */
  const quietOfAnswers = () => made('what an answer says of itself', async () => { const f = await fields(), at = await idsOf(q, ['context', harness.BORN.line, ...Object.values(guardRules.BORN)]);
    return new Set([...await settings(), ...measured(f), ...Object.values(at), ...(await apps()).filter(a => a.command).map(a => a.id)].map(N)); });
  const talk = talks({ q, pub, readers, bodies, files: filesIn, down: (...a) => context.down(...a), quiet: quietOfAnswers, says: SAYS }), talkMemo = new Map();
  async function talkOver(me, p, them) {
    const k = me.id + ':' + p.id, had = talkMemo.get(k); if (had && Date.now() - had.at < 20000) return had.got;
    const got = talk.read(me, p.id, { them }); if (talkMemo.size > 500) talkMemo.clear();
    talkMemo.set(k, { at: Date.now(), got }); got.catch(() => talkMemo.delete(k));
    return got;
  }
  async function talkTold(app, t) {
    const own = app ? new Set([app.id, ...(await listedOn(app).catch(() => [])).map(v => v.id)]) : new Set(), f = talks.fit(t.intents);
    const intents = f.intents.map(n => ({ intent: n.hashtag, by: n.by, answers: n.answers, you: own.has(n.creator), short: n.short, gap: (n.gap || 0) + (n === f.intents[1] ? t.passed : 0), hidden: n.hidden, words: n.words, parts: n.ideas.length, about: n.idea, ideas: n.ideas.map(x => ({ idea: x.hashtag, says: x.words })) }));
    return { ...f, left: f.left + t.passed, whole: f.whole && !t.passed, text: f.intents.map(n => [n.hashtag, n.words, ...n.ideas.map(x => x.words)].join('\n')).join('\n'), say: files => (intents.length ? skill('ShowAConversationFromItsFirstNote', { intents, files: (files || []).map(x => '- ' + x).join('\n') }) : '') };
  }
  // of these pictures and videos, the ones an AI made: their entity was written by a version of an AI app, or by the app itself. Only those are changed or gone on from: a photo a member took is not
  async function madeIn(files) {
    if (!files.length) return [];
    const by = new Map((await q(`SELECT lower(handle) AS h, creator FROM mench.entities WHERE lower(handle) = ANY($1)`, [files.map(f => f.handle.toLowerCase())])).map(r => [r.h, N(r.creator)])), all = await apps(), wrote = new Set((await writersOf([...new Set(by.values())], all)).map(w => w.id).concat(all.filter(a => a.service).map(a => a.id)));
    return files.filter(f => wrote.has(by.get(f.handle.toLowerCase())));
  }
  // the conversation an intent is in, by the links alone: the ids from the intent up to its first intent (the last of them)
  const chainUp = async intentId => [N(intentId), ...(await talk.up(intentId, talks.MOST.up)).map(r => r.id)];
  const readAs = async (row, me) => { const body = row ? await openBody({ id: row.id, body: row.body, creator: row.creator }, me) : null; return body === null || body === undefined ? null : pub.named(String(body), await pub.lookup(q, [body], [])).trim(); };
  // An intent an AI wrote of others for its member alone (an agent's notebook) leads to each closed intent it holds
  // something of: it is told where every one of them may be, whoever may read the intent itself
  const madeFrom = async id => (await q(`SELECT DISTINCT intent_out FROM mench.links WHERE intent_in = $1 AND type = ${NEXT} AND intent_out IS NOT NULL AND entity_in IS NULL AND entity_out IS NULL`, [id])).map(r => N(r.intent_out));
  const fromLines = ids => [...new Set(ids.map(N))].slice(-40).map(id => '#' + id);
  async function answerNow(site, me, p, app, h, { m, keep, tree: read = null, via = {} }, air) {
    let limited = keep.length > 0; const them = await readers.everyone({ id: p.id }), kinds = await kindsNow();      // everybody who reads the answer: what it is told, each of them may read
    // whoever's key pays reads it as well: that counts for what is told beside the question. `spoken`: what of either kind was told, asked about once more as the answer is written (allMay)
    const payer = payerOf(me, h), besides = payer === me.id ? them : await readers.everyone({ id: p.id, also: [payer] }), spoken = { asked: [], beside: [], pays: payer };
    // the question: the intent as its reader sees it, the intents it answers (oldest first), what it shows, and what on Mench bears on it
    const names = await pub.lookup(q, [p.body], []), say = body => pub.named(String(body || ''), names).trim();
    const talk = await talkOver(me, p, them), heard = await talkTold(app, talk), threadIds = new Set([N(p.id), ...talk.ids]);      // the conversation the intent is a reply in, from its first intent on (conversation.js)
    const offAsk = await job.asks(me, p.id, via, via.check ? {} : await askedBy(p.id).catch(() => ({})), async () => (await apps()).find(a => a.command && a.born === jobs$.BORN.job));      // (what is checked is an answer: what it says of itself asks nothing)
    const tree = read || await treeOf(me, p, them);                                 // every intent this one leads on to, to the end
    spoken.asked.push(...talk.ids, ...tree.ids);
    for (const id of tree.ids) threadIds.add(id);
    // Guardrails (guard.js): an intent that holds a word its member never sends, or answers or leads to an intent that does, is
    // sent to no AI. A batch that is coming back was sent before: its answer is written.
    const spaces = await spacesFor(me, p.id), g = await guardOf(me, spaces), never = t => (g.set.never.length ? guardRules.holds(t, g.set.never) : '');
    // who an answer is for (a space, a listing, an owner the intent names), and whose key pays: the member's own, or one shared with a space
    const billed = await billedOf(p.id).catch(() => []);
    air.ids = [...new Set([payer, ...(h.shared ? [h.shared.space.id] : [])])];
    { const word = via.got ? '' : never(say(p.body) + '\n' + heard.text + '\n' + (tree.text || '') + '\n' + (via.teamSaid || ''));
      if (word) {
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, g.born('never'));
        log('[ai] #' + p.hashtag + ' was not sent to @' + app.handle + ' for member ' + me.id + ': it holds a word they never send');
        return;
      } }
    // (the sum-up of a ranking is sent no photo or video: each model read what the intent shows for its own order)
    const files = via.rank && via.rank.step === 'sum' ? [] : [...(await filesOf(p.id)).slice(0, 12), ...tree.files], before = talk.intents.flatMap(n => n.files).filter(f => !files.some(x => x.handle === f.handle));
    // what the conversation showed is shown again, before what the intent itself shows: the photo a first question was about, and the picture or the video a reply is about
    const seenAgain = await seeable(app.service, h.key, before, talks.MOST.files), shown = await seeable(app.service, h.key, files, 12 + TREE.treeFiles, seenAgain.spent);
    // answered as a custom agent (apps/7694826.js): what it is for and its notebook go before the intent, and the agent is an entity the intent references
    const agent = via.agent || null, notebook = agent ? await notebookFor(p, me, agent, payer) : null, role = agent ? agentRules.roleText(agent, notebook) : '';
    // Model Arena (apps/7694832.js): an intent that references @AIReview or @AIConsensus is told what that asks, and for a consensus the answers to weigh
    const arenaSaid = via.check ? arenaRules.checkText({ hashtag: p.hashtag, by: via.check.by }) : await arenaTold(me, p, them, spoken.asked).catch(e => { log('[ai] what a review or a consensus is told could not be read: ' + String(e && e.message).slice(0, 160)); return ''; });
    if (arenaSaid && !via.got) { const word = never(arenaSaid); if (word) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true }); await failedAt(site, me, p.id, app.id, h.model, g.born('never')); return; } }
    if (role && !via.got) { const word = never(role); if (word) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true }); await failedAt(site, me, p.id, app.id, h.model, g.born('never')); return; } }
    // a run of a loop whose writer turned its notebook on: this app is told what it wrote down on the last one, where no agent's notebook is told (apps/7694826.js)
    const ledger = me.viaLoop && me.loopTag && String(p.hashtag).toLowerCase() === String(me.loopTag).toLowerCase() && !(notebook && notebook.on) && !via.rank && !via.flow && !via.team && !via.teamSaid ? await agents.loopBook(me, p.id, app.id, { among: via.together ? via.together.size : 0, standsFor: [...(via.tried || [])][0] }).catch(() => null) : null;
    const book = ledger && ledger.on ? { ...ledger, text: never(ledger.text) ? '' : ledger.text } : null;
    const told = await toldFor(me, p, say(p.body), g, { agent, also: [...talk.ids, ...tree.ids], over: talk.ids, pays: payer });      // the entities it references, and what the ledger holds of each (context.js)
    spoken.beside.push(...told.ids, ...(notebook ? notebook.from : []));
    for (const id of told.ids) threadIds.add(id);
    for (const id of via.teamIds || []) threadIds.add(id);      // a team's lead may point to each part's answer
    const question = skill('ShowANoteWithWhatItReferences', { role, review: arenaSaid, intent: p.hashtag, by: via.check ? via.check.by : '', member: me.handle, words: say(via.check ? talks.own(p.body, { quiet: await quietOfAnswers(), says: SAYS }) : p.body).slice(0, 8000), thread: heard.say(seenAgain.said), tree: tree.text, together: via.teamSaid || '',
      loop: [me.loopTold, book ? agentRules.loopText(book) : ''].filter(Boolean).join('\n\n'),      // a loop's run: the ledger's numbers where its writer may read them, and what Mench does with the answer (server.js, loopRun)
      files: shown.said.map(x => '- ' + x).join('\n'), 'tree shows': tree.files.length > 0, entities: told.text, connections: told.line ? told.line.text : '' });
    // The apps its writer connected, when the intent names one (acts.js): the model may read through the connection at once,
    // in rounds, and propose what would change something, which its member approves on the answer. Only for an intent a person
    // wrote signed in on the site: one written through an API key, an agent or a loop is answered as any intent is, and told
    // nothing of the connection. What every round took is added up: the member's key paid for each.
    const by = await modelEntity(site, app, h.model, h.key);
    // the web, at their own key's cost: whatever its maker lets it look up, or no more than the pages the question names (`opens`)
    const web = !!(app.service && app.service.web && !via.batch), opens = !!(app.service && app.service.opens && !via.batch && /https?:\/\//.test(question));
    // its maker's own sandbox, where the intent references @CodeSandbox and the ledger places the app under it: any member's, at
    // their own key's cost
    const code = !!(via.code && app.service && app.service.code && !via.batch && (await sandboxOf()).has(app.id));
    let through = null;
    // what the member chose for every answer (harness.js): how long, how hard a model thinks, how long it is waited for,
    // whether it is asked once more, and what it may do through a connection (@AIActions)
    const chose = await harnessOf(me, via.check ? 0 : p.id).catch(() => ({})), asking = harness.asking(chose), askedList = via.rank ? [] : askedSays(offAsk, app, me, { web }), askedToldRule = askedRule(askedList, me);      // and what the intent itself asks: its commands
    // (told their connections, @AIConnectionsLine: in an intent its writer alone reads, a connection it does not name may be opened)
    if (acts && !me.viaKey && !me.viaLoop && !via.batch && !via.check && chose.actions !== 'off') { try { through = await acts.acting(me, via.actIntent || p, { model: by.handle, signs: Sx('SayProposedByOnMenchAskedBy7rmd', "Proposed by {} on {Mench}, asked by {}", '@' + by.handle, '@' + me.handle), readOnly: chose.actions === 'read', among: agent ? await agents.usesOf(agent) : null,
        open: chose.line && told.line ? { reads: !besides.open && besides.who.length === 1 && besides.who[0] === N(me.id) } : null }); } catch (e) { through = null; log('[ai] the connections #' + p.hashtag + ' names could not be read: ' + String(e && e.message).slice(0, 160)); } }
    // what this answer is taken to cost, at this version's price, counts against the member's budgets until it is written
    const f = await fields(), shape = shapeOf(me, say(p.body), { tree, files: [...before, ...files], thread: talk.depth, through: !!(through && through.conns), extra: Math.min(told.chars, 60000) + heard.chars, asks: await askedBy(p.id) });      // (how heavy an intent is, is said by the connections it names: one a model may open besides does not make it heavier)
    // the limit an agent's maker set on it: past it, it answers nobody
    if (!via.got && agent) { const past = await agentPast(agent).catch(() => null); if (past) {
      last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: past, guard: true }); await failedAt(site, me, p.id, app.id, h.model, agentRules.BORN.limit);
      log('[ai] #' + p.hashtag + ' was not answered as agent ' + agent.id + ': past the limit its maker set'); return; } }
    // the member's limit on this app or this model (AI Settings): past it, neither is asked, and they are told (their own key: a shared one answers under its space's budgets)
    if (!via.got && !h.shared) { const over = await overLimit(me, f, app.id, by.id);
      if (over) { const B = harness.BORN, born = over.kind === 'app' ? B.appBudget : B.modelBudget;
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.limitSays(over.kind === 'app' ? app.name : await titleOf(app, h.model), over.spent, over.cap, (await titles([born]))[born] || ''), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, born);
        log('[ai] #' + p.hashtag + ' was not asked of @' + app.handle + ' for member ' + me.id + ': past their limit on the ' + over.kind);
        return; } }
    { const at = await listPrice(f, by.id), cost = route.costOf(at, shape.est), own = via.got ? null : h.shared ? (await harnessOf(h.shared.space)).answer : chose.answer, noted = !!(chose.inIntent && chose.inIntent.answer), cap = via.got ? null : h.shared && noted ? Math.min(own || Infinity, chose.answer) : own;      // a shared key answers under its space's budget for one answer, and under what the intent itself says where that is less
      if (via.job && cost && cost > via.left) { via.past = cost; return; }      // more than the job has left of what its member allowed: it waits for their word (job.js)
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
    const makes = app.service.draws || app.service.films ? await madeIn(before) : [], goOn = [talk.depth && !via.rank && !via.check && skill('GoOnWithAConversation', { about: (talk.intents[talk.intents.length - 1] || {}).idea }),
      makes.length && !via.rank && !via.check && skill('MakeOnlyWhatAReplyAsksFor', { made: makes.map(f => '@' + f.handle).join(', '), pictures: app.service.draws ? MEDIA.pictures : '', videos: app.service.films ? MEDIA.videos : '' })];
    // @Batch: the question goes to the maker's batch service, and a hidden link at the intent (@BatchRun: the member at the
    // intent, its number the app, its value the model and the maker's name for the batch) says it is there. The answer is
    // written when the batch comes back, by this same function, handed what came back (via.got).
    if (via.batch && !via.got) {
      const type = (await idsOf(q, [harness.BORN.batchRun]))[harness.BORN.batchRun];
      const sent = type && app.service.batch ? await app.service.batch.submit(h.key, h.model, [rules(app, h.model, me, m, kinds, offAsk.seconds), ...goOn, harness.lengthRule(chose.length), askedToldRule].filter(Boolean).join('\n\n'), [{ text: sending }, ...seenAgain.parts, ...shown.parts]) : { error: Sx('SayCannotBeSentABatchFromHereYet0vtz', "{} cannot be sent {a batch} from here yet", app.service.who) };
      const shut = [...(await readers.limitsOf([...spoken.asked, ...spoken.beside])).values()].some(Boolean);      // told an intent not everyone may read: said, for the answer to go by when it is written
      if (sent.error) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: sent.error, ...(sent.trouble ? { trouble: sent.trouble } : {}) }); log('[ai] #' + p.hashtag + ' was not sent to the batch service of ' + app.service.who + ' for member ' + me.id); return; }
      await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_intent_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, type, me.id, p.id, app.id, h.model + ' ' + sent.id + (g.mask.mark() || shut ? '~' + g.mask.mark() : '') + (shut ? '~shut' : '')]);
      last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), batch: true, note: harness.sentSays(app.service.who) });
      log('[ai] #' + p.hashtag + ' was sent to the batch service of ' + app.service.who + ' (' + h.model + '), for member ' + me.id);
      return;
    }
    let got = null, spent = null, lost = null, rounds = 0, retried = false;      // lost: what a first asking took that came to nothing
    air.read();      // what it is told is read: its turn goes to the next answer in line, and none is held while its maker answers
    const began = Date.now();
    // what it says so far, as whoever asked may read it while it is written (writingOf): whole sentences, the masks put back, and nothing of it once it holds a word they never want
    // in an answer. A ranking is written in a shape of its own, and what an answer asks a connection for is no part of it
    if (!via.got && !via.rank) air.shows = () => { const v = standard.soFar(air.said), so = v && g.mask.on ? g.mask.backIn(v) : v, word = so && g.set.neverAnswer.length ? guardRules.holds([so.title, so.text, ...so.ideas.flatMap(x => [x.title, x.text])].join('\n'), g.set.neverAnswer) : ''; return word ? { held: word } : so; };
    for (;;) {
      air.said = '';
      // an answer that acts is asked round after round: the rules and the question stay the same and are marked for the
      // maker's cache (where it keeps one on request), and what its actions found so far follows as a part of its own
      const said = through ? g.mask.out(through.said()) : '', fixed = [{ text: sending }, ...seenAgain.parts, ...shown.parts];
      if (through) fixed[fixed.length - 1] = { ...fixed[fixed.length - 1], cache: true };      // the mark goes on the last part that stays the same, so what the intent shows is kept with it
      // The web and its member's apps are never read in one answer: a page that takes a model over would have it carry off what it reads
      // in them. Whichever comes first closes the other: a connection the intent names from the start, the web from the first look on
      const onWeb = (web || opens) && !(through && through.holds());
      const askIt = () => askWhole(app.service, h.key, h.model, [rules(app, h.model, me, m, kinds, offAsk.seconds), ...goOn, web && !onWeb && skill.line('KeepTheWebAndAppsApart', 'apps first', { member: me.handle }), code && skill('RunCodeToBeExact'), via.rank && !via.got && RANK_RULE[via.rank.step](via.rank), !via.rank && harness.lengthRule(chose.length), askedToldRule, through && g.mask.out(through.rules)].filter(Boolean).join('\n\n'), said ? [...fixed, { text: said }] : fixed, { web: onWeb && web && skill('SearchTheWebForWhatIsCurrent'), opens: onWeb && opens && skill('OpenThePagesAnIntentNames'), cache: !!through, code, ...asking, ...(air.shows ? { hears: t => { air.said = t; } } : {}) });
      got = via.got ? via.got : await askIt();
      // @AIRetry: an app that could not be reached, took too long or took no more requests just then is asked once more,
      // once for an answer, and never once something was read through a connection
      if (!via.got && chose.retry && !retried && !spent && !rounds && harness.retries(got)) {
        retried = true; log('[ai] @' + app.handle + ' is asked once more for #' + p.hashtag + ', for member ' + me.id + ': ' + (got.how || 'no answer'));
        lost = got.used || null; air.said = ''; await wait(harness.RETRY_WAIT); got = await askIt();
      }
      if (!through) break;
      if (got.web) through.shut();
      if (got.error) {      // it stopped part way: what the rounds before it took is still said, on an answer that says so
        if (spent) spent = plusUsed(spent, got.used);
        if (spent) got = { text: JSON.stringify({ title: Sx('SayStoppedAnsweringBeforeItHadFinished995z', "{} stopped answering before it had finished", app.service.who), summary: Sx('SayItReadThroughYourConnectionForRoundsAndThenS42mm', "It read through your {connection} for {} rounds and then stopped answering: {}. Nothing was changed. Ask again.", rounds, String(got.error).slice(0, 300)) }), used: null };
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
    // an app that was asked and did not answer leaves a link of the hidden type @FailedAnswer at the intent: the member at
    // the intent, its number the app, its value the model and the kind of trouble. Never the service's own words
    const failed = async kind => failedAt(site, me, p.id, app.id, h.model, kind, got.used ? { used: got.used, cost: await costNow(f, by.id, got.used, app.id).catch(() => null) } : null, payer);
    const called = () => titleOf(app, h.model);      // what this version is called on the ledger
    if (got.error) {
      const gone = await withdrawn(app, h.key, h.model, got);
      if (gone) got.error = gone.instead ? Sx('SayNoLongerOffersItOffersChooseItOrAnotherModel24w3', "{} no longer offers {}. It offers {}: choose it, or another {model}, for this {connection}", app.service.who, h.model, gone.instead) : Sx('SayNoLongerOffersChooseAnotherModelForThisConne83gz', "{} no longer offers {}. Choose another {model} for this {connection}", app.service.who, h.model);
      last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: got.error, ...(got.trouble ? { trouble: got.trouble } : {}) }); log('[ai] @' + app.handle + ' did not answer #' + p.hashtag + ' for member ' + me.id + (gone ? ': its model is offered no more' : got.how ? ': ' + got.how : ''));
      await failed(gone ? 'gone' : got.trouble || 'error');
      // @AIFallback: another app the member connected answers in its place, the one the rules choose among the rest. Not
      // once something was read through a connection, and not in place of an app the same intent asks anyway.
      if (via.fallback && !spent) {
        const tried = new Set([...(via.tried || []), app.id]), r = route.choose((await candidates(me, f, new Set([...tried, ...(via.together || [])]), me.viaKey || me.viaLoop ? null : await sharedFor(me, spaces))).filter(c => !via.check || arenaRules.makerOf(c.the, c.h.model) !== via.check.maker), { policy: via.policy || 'balanced', weight: shape.w.weight, need: via.check ? { ...shape.need, web: true } : shape.need, est: shape.est, cap: chose.answer });
        if (r && r.pick && !(await sharedStop(r.pick.h, f))) {
          log('[ai] @' + r.pick.the.handle + ' (' + r.pick.name + ') answers #' + p.hashtag + ' in place of @' + app.handle + ', for member ' + me.id);
          return answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { ...via, tried, fell: via.fell || { from: await called(), trouble: got.trouble || '' } } });
        }
      }
      hears(me, p, via, air, { title: Sx('SayDidNotAnswer50me', "{} did not answer", await called()), body: String(say(p.body) || '').split('\n')[0].slice(0, 200), to: '/' + p.hashtag });
      return;
    }
    let plan = planOf(got.text, kinds.ideas);
    if (!plan.kind && !via.rank && plan.entities.length > 1 && (offAsk.all || []).some(c => c.born === harness.BORN.rank)) plan.kind = kinds.ideas.find(k => k.ranked) || null;      // asked to rank, and it said no kind: what it names stands the best first all the same
    // (the marks of the pages it cites stay where it speaks: a name has none, nor what is said beside one, nor a text its reader takes along)
    for (const x of plan.entities) for (const k of ['name', 'maker', 'is', 'says']) x[k] = webpages.placed(x[k]);
    for (const x of plan.ideas) x.about = webpages.placed(x.about);
    plan.writing = webpages.placed(plan.writing);
    if (!plan.title && !plan.summary) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: Sx('SaySentBackAnEmptyAnswer6ylp', "{} sent back an empty answer", app.service.who) }); await failed('empty'); return; }
    // Guardrails (guard.js). The masks: each stand-in for an address, a number or a word is put back, so the answer reads
    // as if nothing was hidden. For a batch only when what would be masked now is what was masked when it was sent (the
    // mark on its link): otherwise its stand-ins stay, since which stood for what can no longer be said for sure.
    if (g.mask.on && (!via.got || (via.mark || '') === g.mask.mark())) plan = g.mask.backIn(plan);
    // An answer that holds a word its member never wants in one is held back: in its place the answer says which word.
    // What it took is counted as for any answer, and nothing it asked to be drawn is made.
    let held = '';
    if (g.set.neverAnswer.length) {
      held = guardRules.holds(webpages.placed(standard.wordsOf(plan)), g.set.neverAnswer);
      if (held) { plan = { ...plan, kind: null, title: harness.heldTitle(await called()), summary: harness.heldSays(held, g.field('neverAnswer')), writing: '', entities: [], ideas: [], pictures: [], videos: [] }; log('[ai] an answer of @' + app.handle + ' to #' + p.hashtag + ' was held back for member ' + me.id + ': it holds a word they never want in one'); }
    }

    // from here on the answer is written: to the intent as it stands now, under the limits it has now
    const stands = await standsNow(p, me, m, { told: via.got ? {} : spoken, past: via.past });
    // An answer that broke off and did not go on, where whoever asked is there to say what becomes of it: they alone read it until they do (settleHalf)
    const half = got.short && !me.viaLoop && !me.viaKey && !via.rank && !via.flow && !via.team && !via.teamSaid && !via.batch && !via.check ? await bornAs('halfanswer') : null;
    keep = half ? [m.mark(ID.INCLUDES_ANY) + me.handle] : stands.keep; limited = keep.length > 0;

    // A ranking (rank.js). The model that goes first lists the things: each is made an entity, or found again, before a word
    // is written, and its intent is the list alone. A model that ranks has its order written under its answer, a line for
    // each thing: the entity, a space, its place. The sum-up has the places by average written under it. An answer that
    // was held back writes none of it.
    const rk = via.rank && !held && f.rank && f.things ? via.rank : null;
    const readBack = webpages.placed(g.mask.on && (!via.got || (via.mark || '') === g.mask.mark()) ? g.mask.back(String(got.text || '')) : got.text);
    let rankList = null, rankLines = [];
    if (rk && rk.step === 'list') {
      const things = rk.given ? [] : ranking.thingsOf(readBack);
      // (things the intent references already are the set: what the model wrote says what the intent tells of each, and nothing is made)
      if (rk.given) { const all = ranking.factsFor(readBack, rk.given), things = all.filter(t => t.ranked !== false); rankList = { things, made: 0, found: things.length, left: all.filter(t => t.ranked === false) }; }      // (an entity the intent references beside its things, the shop that sells them say, is left out of the set)
      if (things.length > 1) {
        try { rankList = await thingsMade(site, me, by, p, things); } catch (e) { rankList = null; if (e instanceof Say) last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: e.message }); log('[ai] the things #' + p.hashtag + ' asks to rank were not put on the ledger: ' + String(e && e.message || e).slice(0, 160)); }
        if (rankList && rankList.things.length < 2) rankList = null;
      }
      if (rankList) {
        plan = { ...plan, ideas: [], pictures: [], videos: [] };
        rankLines = ['@' + f.things.handle + ' ' + harness.rankListSays(rankList.things.length, rankList.made, rankList.found), ...rankList.things.map(t => '@' + t.handle + (t.facts ? ' ' + t.facts : '')),
          '@' + f.rank.handle + ' ' + harness.rankLeadSays(rk.why, await called(), rk.why === 'chosen' ? rk.field : rk.asked),
          ...(rankList.left || []).map(t => '@' + t.handle + ' ' + harness.rankLeftSays())];      // (after @AIRanking, which closes the list: an entity left out is referenced, and is not one of its things)
      } else rankLines = ['@' + f.rank.handle + ' ' + harness.rankNothingSays()];
    } else if (rk && rk.step === 'rank') {
      const order = ranking.ranksOf(readBack, rk.things.map(t => t.handle), Object.fromEntries(rk.things.map(t => [t.handle, t.name])));
      rankLines = order.length > 1 ? [...order.map(x => '@' + x.handle + ' ' + x.n), '@' + f.rank.handle + ' ' + harness.rankSays(order.length, rk.things.length, rk.list)] : ['@' + f.rank.handle + ' ' + harness.rankNoneSays(rk.list)];
    } else if (rk && rk.step === 'sum') {
      const placed = rk.table.things.filter(t => t.place !== null);
      rankLines = [...placed.map(t => '@' + t.handle + ' ' + harness.rankPlaceSays(t.place, placed.length, ranking.meanSays(t.mean), t.count)), '@' + f.rank.handle + ' ' + harness.rankSumSays(rk.table.columns.length, rk.table.things.length, rk.list)];
    }
    // what the answer may point to: the entities and intents it was shown, and those that are open to everyone
    // (the entities an answer is measured by are the platform's to reference, not the AI's: in its own words they stay words)
    const mine = measured(f);
    for (const u of Object.values(g.set.entities)) mine.push(u.id);
    for (const u of billed) mine.push(u.id);
    const ok = { marks: new Set(AI_LINKS.map(id => m.mark(id)).filter(Boolean)), settings: new Set([...await settings(), ...mine]), intents: threadIds, answered: N(p.id), reply: m.mark(REPLY) };
    // a line of the model's that only says it replies to the intent it answers says nothing a reader needs: the lead replies to it
    const wiring = new RegExp('^[ \\t]*[-+!?:;.,|=_~^*]?#' + p.hashtag + '[ \\t]*$', 'gim'), unwired = t => String(t || '').replace(wiring, '').replace(/^\n+/, '');
    // Every intent of the answer names the member who asked, so each can be traced on its own wherever it is met. On a
    // limited answer that line is an Admin Entity link, which is also what lets the member read it; and every intent keeps
    // the limits of the intent that asked.
    const ask = peopleLines(me, h, limited, m), rest = keep.join('\n');
    // Every intent written in a run a loop set off answers that loop in a public reply, wherever else it stands: an idea of
    // the answer, or an answer to a step of the loop's tree
    const loopTag = await loopNow(me), loopBack = loopTag ? m.mark(REPLY) + loopTag : '';
    // The pages of the web the answer stands on (webpages.js). An intent of it that cites one references it there, or under its title, and one
    // Mench does not hold yet is written as an entity in the same change
    const pages = held ? [] : (got.pages || []).length ? got.pages : webpages.stands(got.text, got.opened || []), standsOn = new Set();
    const withPages = full => async run => { const cites = webpages.cited(full), at = new Map((webPages ? await webPages.write(run, site, by.id, cites.map(n => pages[n - 1]).filter(Boolean), { looked: true }) : []).map(x => [x.url, x.handle]));
      return webpages.placed(full, n => { const x = pages[n - 1]; return !x ? '' : at.has(x.url) ? '@' + at.get(x.url) : x.url; }); };
    const writeOne = async (title, text, is, tail, more) => {      // is: the lines that say what it is and what it names (standard.linesOf)
      const budget = { left: MEDIA.refs };
      const cites = webpages.cited(text), under = webpages.cited(title).filter(n => !cites.includes(n)); for (const n of [...cites, ...under]) standsOn.add(n);
      const head = webpages.placed(await protocol(unwired(title), ok, { left: 0 })).replace(/\n/g, ' '), body = [await protocol(unwired(text), ok, budget), under.map(n => '⟦' + n + '⟧').join('')].filter(Boolean).join('\n');
      const back = loopBack && !String(tail || '').toLowerCase().split('\n').includes(loopBack.toLowerCase()) ? loopBack : '';
      const full = [head, body, is, tail, back, ask, rest, more].filter(x => x && x.trim()).join('\n');
      // Two versions asked the same thing often title an idea alike, and both look for a free hashtag at the same moment:
      // the one that finds it taken by the time it writes looks again.
      const base = pub.intentTag(head + '\n' + body, head).base;
      for (let turn = 0; ; turn++) {
        try { return await writing.run(async () => {
          if (halt.at) return new Promise(() => {});      // the server is stopping and has begun to note what is still out (cutShort): this answer is noted with the rest and asked again, never written as well
          halt.writing++;
          try { return await pub.publish(wpool, wq, { site, me: { id: by.id, admin: false }, text: full, first: pages.length ? withPages(full) : undefined, hashtag: limited ? undefined : await pub.freeTag(wq, base), language: plan.language || undefined }); } finally { halt.writing--; } }); }      // a limited answer is named at random, as a limited intent is: a hashtag made from its title would tell what was asked      // its language is referenced when it is not English
        catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
      }
    };
    // The pictures and video it asked for: made with the member's own key by the service's own models (the first on the
    // app's list of image or video models on the ledger that the key can use), kept like a member's file, and written on
    // the ledger as an entity of its own by this version. Each is referenced on a line of its own in the intent it belongs to,
    // its caption the rest of the line, so it shows to everyone who can read that intent. What each is taken to cost is
    // added to the answer's: the model that made it is priced on the ledger (@ImagePrice a picture, @VideoPrice a
    // second, or by the token for a picture model priced that way, from the tokens the service reported).
    // what the text costs a million tokens: the version's prices, and for an answer that came through a batch the share of them its maker charges for one
    const listed = await priceOf(f, by.id), cut = via.batch && via.got ? via.batch : 1;
    const textPrice = listed && cut !== 1 ? { ...listed, ...Object.fromEntries(['input', 'output', 'cached', 'wrote'].filter(k => listed[k] !== undefined).map(k => [k, listed[k] * cut])) } : listed;
    const many = plan.ideas.length > 1 || plan.ideas.some(x => x.kind), pics = new Map(), drawn = [], spentOn = [], missed = [];      // pics: idea index (-1 the lead) → the lines that reference its pictures and video
    const wanted = [...plan.pictures.map(x => ({ ...x, kind: 'image' })), ...(plan.videos || []).map(x => ({ ...x, kind: 'video' }))], chosen = {};
    const go = [];
    // @AIPicturesAndVideo: where the member chose that no video, or neither, is made, what the answer asked for is not made, and it says so
    const mediaField = chose.media && chose.media !== 'all' && wanted.length ? (await titles([harness.BORN.media]).catch(() => ({})))[harness.BORN.media] || '' : '';
    for (const x of wanted) {
      const film = x.kind === 'video', can = film ? app.service.films : app.service.draws;
      if (chose.media === 'none' || (chose.media === 'pictures' && film)) { missed.push(harness.mediaSays(mediaField, film).replace(/\.$/, '')); continue; }
      if (!can || !keepFile) { missed.push(film ? Sx('SayDoesNotMakeVideoHere8tgv', "{} does not make video here", app.service.who) : Sx('SayDoesNotMakePicturesHere033w', "{} does not make pictures here", app.service.who)); continue; }
      if (!chosen[x.kind]) {
        const list = await mediaOf(app, x.kind);
        let model = ''; try { model = await app.service.pickMedia(h.key, x.kind, list.map(v => v.model)); } catch (e) { model = ''; }
        const entity = list.find(v => v.model === model) || null;
        chosen[x.kind] = { model, entity, price: entity ? await priceOf(f, entity.id) : null };
      }
      const c = chosen[x.kind];
      if (!c.model) { missed.push(film ? Sx('SayYourKeyOffersNoModelThatMakesVideo9wf9', "Your {} key offers no {model} that makes video", app.service.who) : Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no {model} that makes pictures", app.service.who)); continue; }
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
      const as = r.model === x.model ? null : (await listedOn(app, x.kind)).find(v => v.model === r.model);      // (another of its maker's models did it: at that one's price)
      spentOn.push({ kind: x.kind, use, price: r.model === x.model ? x.price : as ? await priceOf(f, as.id) : null });
      try { return { ...x, file: await keepFile(site, by, r.bytes, limited) }; } catch (e) { return { ...x, error: x.kind === 'video' ? Sx('SayTheVideoWasMadeButCouldNotBeKept', "The video was made but could not be kept") : Sx('SayThePictureWasMadeButCouldNotBeKept', "The picture was made but could not be kept") }; }
    }));
    for (const x of results) {
      if (!x.file) { missed.push(x.error); log('[ai] a ' + x.kind + ' for an answer to #' + p.hashtag + ' was not made: ' + x.error); continue; }
      const at = many && x.idea >= 0 && x.idea < plan.ideas.length ? x.idea : -1;
      pics.set(at, [...(pics.get(at) || []), '@' + x.file.handle + (x.caption ? ' ' + webpages.placed(x.caption) : '')]); drawn.push(x);
    }
    const picsOf = at => (pics.get(at) || []).join('\n');
    const things$ = await namesOf(site, me, by, plan, { asked: [N(p.id), ...(via.teamIds || [])], make: !limited, never: ok.settings, own: !rk });      // (a ranking writes its own lines for its things)
    // An idea is an intent of its own and leads on to those that belong to it, and the lead to the rest, in order; the deepest are written first. One idea of no kind is the answer itself
    const made = [], ideas = standard.treeOf(plan.ideas), top = [], leads = list => list.map(x => m.mark(NEXT) + x.hashtag).join('\n');
    const writeIdea = async i => { const x = plan.ideas[i], [first, ...more] = x.text.split('\n'), under = []; for (const k of ideas.under.get(i) || []) under.push(await writeIdea(k));
      const done = await writeOne(x.title || first, x.title ? x.text : more.join('\n'), standard.linesOf(x.kind, things$.about(x.about)), leads(under), picsOf(i)); made.push(done); return done; };
    if (many) for (const i of ideas.top) top.push(await writeIdea(i));
    const only = !many && plan.ideas[0] ? plan.ideas[0] : null;
    const leadText = [plan.summary, plan.writing, only && only.text !== plan.summary ? (only.title && only.title !== plan.title ? only.title + '\n' : '') + only.text : ''].filter(Boolean).join('\n\n');
    const tail = [stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', via.end ? m.mark(REPLY) + via.end : '', leads(top)].filter(Boolean).join('\n');      // (what came of a job replies to its plan too: job.js)
    // the lead ends with what the whole answer took: the tokens the service counted, and their cost where the version is priced
    if (got.used && got.used.searches) { const p = await priceOf(f, app.id); spentOn.push({ kind: 'search', use: { searches: got.used.searches }, price: p && p.search !== undefined ? p : null }); }
    let took = [];
    try { took = tally(f, { used: got.used, price: textPrice }, spentOn); } catch (e) { log('[ai] what an answer to #' + p.hashtag + ' took could not be worked out: ' + e.message); }
    // what it proposed through a connection: a line of the lead for each, which references @PMSActions; kept, a private value, once the lead is written
    const proposes = through && through.proposed() ? await through.lines().catch(() => []) : [];
    // What the harness decided for this answer, said on it as an intent says anything: a reference with its reason after it.
    // @Auto with why this model was chosen; @AIFallback with what it stands in for; a budget that is spent, or one this
    // answer took past four fifths. Each is a mention with a value on the ledger, like the counts above them.
    const said = [];
    try {
      if (via.auto && f.auto) said.push('@' + f.auto.handle + ' ' + via.auto);
      if (via.check) said.push('@' + via.check.handle + ' ' + Sx('SayAskedForWithOnePress9u4n', "asked for with one press"));      // by this it is known as a check
      if (via.team && f.team) said.push('@' + f.team.handle + ' ' + via.team);
      if (via.flow && f.flow) said.push('@' + f.flow.handle + ' ' + via.flow);
      if (via.part) said.push(via.part);      // which step of which plan it is (job.js)
      if (via.fell && f.fell) said.push('@' + f.fell.handle + ' ' + harness.fellSays(via.fell.from, via.fell.trouble, await called()));
      if (half) said.push('@' + half.handle + ' ' + Sx('SayItBrokeOffBeforeItsEndOnlyYouReadItUntilYouP6nn6', "it broke off before its end: only you read it, until you publish it or drop it"));
      else if (got.on || got.short) { const cu = await bornAs('answercutshort'); if (cu) said.push('@' + cu.handle + ' ' + (got.short ? Sx('SayItBrokeOffBeforeItsEndThisIsAsFarAsItGoes8hls', "it broke off before its end: this is as far as it goes") : Sx('SayItBrokeOffAndWentOnFromItsOwnLastWord2475', "it broke off and went on from its own last word"))); }
      if (seconds > 0 && f.time) said.push('@' + f.time.handle + ' ' + seconds);
      if (rounds > 0 && f.rounds) said.push('@' + f.rounds.handle + ' ' + rounds);
      if (got.used && got.used.runs && f.runs) said.push('@' + f.runs.handle + ' ' + got.used.runs);      // how many times it ran code in its maker's sandbox
      if (via.code && !code && f.sandbox) said.push('@' + f.sandbox.handle + ' ' + (via.batch ? harness.sandboxBatchSays() : harness.sandboxNoneSays(app.service.who || app.name)));
      if (told.intents || told.entities.length > 1) { const cu = await bornAs('context'); if (cu) said.push('@' + cu.handle + ' ' + Sx('SayIntentsOfEntities62fb', "{} {intents} of {} {entities}", told.intents, told.entities.length)); }      // what it was told of the entities the intent references
      if (told.line && told.line.n) { const lf = (await idsOf(q, [harness.BORN.line]))[harness.BORN.line], [lu] = lf ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [lf]) : []; if (lu) said.push('@' + lu.handle + ' ' + told.line.n); }      // told its member's connections, in a line for each: how many, said as every kind told is (which ones is theirs to see, in Entities)
      if (agent) said.push('@' + agent.handle + ' ' + Sx('SayAnsweredAsThisAgentWhichMade3v03', "answered as this {agent}, which @{} made", me.handle));      // an answer written as a custom agent names it: a reply to it is answered as the agent again
      for (const c of (offAsk.all || []).filter(x => !via.rank && (x.of || askedList.some(y => y.id === x.id)))) said.push('@' + c.handle + ' ' + Sx('SayAnsweredThisWayBecauseTheIntentAsksForIt87id', "answered this way because the {intent} asks for it"));      // what the intent asked of the answer is said on it: whoever reads an answer that only argues against knows that it was asked to
      for (const u of billed) said.push('@' + u.handle + ' ' + BILLED);      // who this answer is for: what AI Usage splits costs by
      { const what = guard.masked(g.set, g.mask.counts()); if (what && g.set.entities.mask) said.push('@' + g.set.entities.mask.handle + ' ' + harness.maskSays(app.service.who, what)); }
      if (held && g.set.entities.neverAnswer) said.push('@' + g.set.entities.neverAnswer.handle + ' ' + harness.heldLine(held));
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
          const name = async u => u ? ((await q(`SELECT name FROM mench.entities WHERE id = $1`, [u.id]))[0] || {}).name || u.handle : '';
          for (const [k, cap, to] of [['day', set.day, f.dayCap], ['week', set.week, f.weekCap], ['month', set.month, f.monthCap]]) if (cap && to) passed(await name(to), k, before[k], cap);
          if (each && lim.apps.get(app.id)) passed(app.name, 'month', each.apps.get(app.id) || 0, lim.apps.get(app.id));
          if (each && lim.models.get(N(by.id))) passed(await titleOf(app, h.model), 'month', each.models.get(N(by.id)) || 0, lim.models.get(N(by.id)));
          if (rows.length) { rows.sort((x, y) => y.share - x.share); Promise.resolve(alert(site, me, rows)).catch(e => log('[ai] the spend alert for member ' + me.id + ' was not sent: ' + String(e && e.message).slice(0, 160))); }
        }
      }
    } catch (e) { log('[ai] what the harness decided for an answer to #' + p.hashtag + ' could not be said: ' + String(e && e.message).slice(0, 160)); }
    for (const n of webpages.cited(plan.title + '\n' + leadText)) standsOn.add(n);
    const unsaid = pages.map((x, i) => i + 1).filter(n => !standsOn.has(n)).slice(0, webpages.MOST.end).map(n => '⟦' + n + '⟧').join('\n');      // cited in none of the words that are kept: named after them
    const done = await writeOne(plan.title || plan.summary.split('\n')[0], [leadText, unsaid].filter(Boolean).join('\n\n'), standard.linesOf(plan.kind, things$.list), tail, [picsOf(-1), ...proposes, ...rankLines, ...took, ...said].filter(Boolean).join('\n'));
    air.written = true;      // the answer stands on the ledger: a server that stops from here on does not note it as cut off (cutShort)
    // what it was told is noted at each of those intents and entities, with the characters told and what they cost at this model's input price
    // where that is in US dollars (apps/7723776.js, toldAt). An answer stands whether or not this is written
    try { const usd = f.usd && textPrice && textPrice.input !== undefined && textPrice.currency === N(f.usd.id); await context.toldAt(site, me, done, told.told, usd ? textPrice.input : null); }
    catch (e) { log('[ai] what #' + done.hashtag + ' was told could not be noted: ' + String(e && e.message).slice(0, 160)); }
    // an agent that keeps a notebook: the one this answer handed back stands from now on, kept as an intent by the version that wrote it
    if (book && plan.notebook) agents.loopKeep(site, me, { id: N(p.id), hashtag: p.hashtag }, app.id, webpages.placed(plan.notebook), { app, h, model: h.model }, { was: book.text, among: via.together ? via.together.size : 0 }).catch(e => log('[ai] the notebook of loop #' + p.hashtag + ' was not kept: ' + String(e && e.message).slice(0, 160)));
    if (agent && notebook && notebook.on && plan.notebook) agents.intentKeep(site, me, agent, webpages.placed(plan.notebook), { app, h, model: h.model }, { had: notebook.from, id: p.id, closed: limited }).catch(e => log('[ai] the notebook of @' + agent.handle + ' was not kept: ' + String(e && e.message).slice(0, 160)));
    // @AIAnswerNotifications: where the member chose so, one email for an intent of theirs that is answered: the first answer to stand. Not
    // a run of a loop, a part of a team or a workflow, or a ranking. Never waited for by the answer.
    if (chose.email && answered && !me.viaLoop && !via.check && !via.rank && !via.flow && !via.team && (via.end || (!via.teamSaid && await firstToStand(me, p.id, done.id).catch(() => true))))
      Promise.resolve(titleOf(app, h.model)).then(who => answered(site, me, { answer: done.hashtag, title: String(plan.title || '').slice(0, 200), by: who })).catch(e => log('[ai] member ' + me.id + ' was not emailed of an answer: ' + String(e && e.message).slice(0, 160)));
    if (proposes.length) await through.keep(by, done);
    { const who = await called(), waits = !!half || proposes.length > 0; hears(me, p, via, air, { waits, title: half ? Sx('SayBrokeOffPublishWhatCameOfItOrDropIt1xs9', "{} broke off: publish what came of it, or drop it", who) : proposes.length ? Sx('SayProposesAChangeWhichWaitsForYourYes1d78', "{} proposes a change, which waits for your yes", who) : Sx('SayAnswered6ay1', "{} answered", who), body: String(plan.title || '').slice(0, 200), to: '/' + done.hashtag }); }
    if (rankList) done.things = rankList.things;            // the list of a ranking hands its things to the run (rankRun)
    stopMemo.delete(me.id); last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), intent: done.hashtag, ideas: made.length, shaped: plan.shaped, used: got.used || undefined,
      pictures: drawn.filter(x => x.kind === 'image').length || undefined, videos: drawn.filter(x => x.kind === 'video').length || undefined, missed: [...new Set(missed)].join('. ') || undefined });
    log('[ai] @' + by.handle + ' answered #' + p.hashtag + ' as #' + done.hashtag + ' with ' + made.length + ' idea intents' + (limited ? ', keeping its ' + keep.length + ' limits' : '') + (shown.parts.length ? ', having seen ' + shown.parts.length + ' pictures or videos' : '') + (tree.intents ? ', shown the ' + tree.intents + ' intents of its tree' : '') + ', asked by member ' + me.id);
    return done;
  }

  // @AllPhotoAgents and @AllVideoAgents. The intent itself says what to make: its words, without the lines that only reference
  // entities or intents. Each connected app that makes pictures (or video) makes one with the member's own key, by the first model on
  // the app's list of image (or video) models on the ledger that the key can use, as an answer's own pictures are made. Each
  // writes one reply, by the entity that stands for that model (by the app itself when the ledger does not list the model): the
  // words it was made from as its title, the picture or video on a line of its own, the member who asked, the limits of the intent
  // that asked, and what it took.
  // `agent`: @AllPhotoAgents or @AllVideoAgents, which the intent references. Where the intent is a reply, what it answers goes with
  // it: "draw this" under an idea says nothing by itself. (A reply to a picture or a video an AI made is answered like any
  // other, by the app that made it, which makes another where the reply asks for one: answerNow.)
  // Under way like an answer is, and noted at the intent where nothing comes of it, so its writer sees which is missing and can
  // ask for it once more. One a restart cuts off is not made again by itself: it may have been made and paid for already.
  async function make(site, me, p, app, h, kind, more) {
    const mine = { site, me, intent: p, app, model: '', at: Date.now(), once: true, plain: false }; underWay.add(mine);
    try { return await makeNow(site, me, p, app, h, kind, more, mine); } catch (e) { await failedAt(site, me, p.id, app.id, mine.model, 'error'); throw e; } finally { underWay.delete(mine); }
  }
  async function makeNow(site, me, p, app, h, kind, { m, keep, agent = null }, mine) {
    let limited = keep.length > 0; const what = kind === 'video' ? 'video' : 'picture', k = me.id + ':' + app.id;
    const fail = async (error, trouble) => { last.set(k, { ok: false, at: Date.now(), error, ...(trouble ? { trouble } : {}) }); await failedAt(site, me, p.id, app.id, mine.model, trouble || 'error'); log('[ai] @' + app.handle + ' made no ' + what + ' for #' + p.hashtag + ', asked by member ' + me.id + ': ' + error); };
    // an intent's own words: without the agent it asks, and without the lines that only reference
    const saidIn = async body => pub.named(String(body || ''), await pub.lookup(q, [body], [])).replace(agent ? new RegExp('[^\\sA-Za-z0-9@#]{0,3}@' + agent.handle + '(?![A-Za-z0-9])', 'gi') : /$^/, ' ').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(l => l && !/^(?:[^\sA-Za-z0-9@#]{0,3}[@#][A-Za-z0-9]+\s*)+$/.test(l)).join('\n').slice(0, 3000).trim();
    const words = await saidIn(p.body);
    if (!words) return fail(kind === 'video' ? Sx('SaySayInTheIntentWhatTheVideoShouldShow', "Say in the {intent} what the video should show") : Sx('SaySayInTheIntentWhatThePictureShouldShow', "Say in the {intent} what the picture should show"));
    const them = await readers.everyone({ id: p.id }), tree = await treeOf(me, p, them), above = await talkOver(me, p, them), over = talks.fit(above.intents.slice(-1)).intents[0], about = over && !over.hidden ? [over.words, ...over.ideas.filter(x => !over.idea || x.hashtag === over.idea).map(x => x.words)].join('\n\n').slice(0, 1500) : '';
    const words0 = skill('MakeWhatANoteDescribes', { words: words.slice(0, tree.text || about ? 1500 : 3000), video: kind === 'video', tree: [about, tree.text].filter(Boolean).join('\n\n') }).slice(0, 3000);      // the tree it starts goes with it, as far as a model that makes pictures takes words
    // Guardrails (guard.js): the words a picture is made from are sent to a model too
    const g = await guardOf(me, await spacesFor(me, p.id)), barred = g.set.never.length ? guardRules.holds(words0, g.set.never) : '';
    if (barred) { await failedAt(site, me, p.id, app.id, '', g.born('never')); last.set(k, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, barred, g.field('never')), guard: true }); return; }
    const prompt = g.mask.out(words0);
    if (!keepFile) return fail(kind === 'video' ? Sx('SayDoesNotMakeVideoHere8tgv', "{} does not make video here", app.service.who) : Sx('SayDoesNotMakePicturesHere033w', "{} does not make pictures here", app.service.who));
    const list = await mediaOf(app, kind);
    let model = ''; try { model = await app.service.pickMedia(h.key, kind, list.map(v => v.model)); } catch (e) { model = ''; }
    mine.model = model;
    if (!model) return fail(kind === 'video' ? Sx('SayYourKeyOffersNoModelThatMakesVideo9wf9', "Your {} key offers no {model} that makes video", app.service.who) : Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no {model} that makes pictures", app.service.who));
    const entity = list.find(v => v.model === model) || null, f = await fields(), price = entity ? await priceOf(f, entity.id) : null;
    const seconds = kind === 'video' ? (await askedBy(p.id).catch(() => ({}))).seconds : 0;      // how long the intent asks it to be (@VideoLength)
    let r = null; try { r = kind === 'video' ? await app.service.film(h.key, prompt, model, seconds) : await app.service.draw(h.key, prompt, model); } catch (e) { r = null; }
    if (!r || !r.bytes) return fail((r && r.error) || (kind === 'video' ? Sx('SayTheVideoCouldNotBeMade', "The video could not be made") : Sx('SayThePictureCouldNotBeMade', "The picture could not be made")), r && r.trouble);
    // what it cost is counted once it is made, kept or not: the member's key paid for it
    const use = kind === 'video' ? { seconds: Math.round(N(r.seconds) * 10) / 10 } : r.used ? { ...r.used, images: 1 } : { images: 1 };
    const by = entity ? { id: entity.id, handle: entity.handle } : { id: app.id, handle: app.handle };
    const stands = await standsNow(p, me, m, { told: { asked: [...tree.ids, ...above.ids] } }); keep = stands.keep; limited = keep.length > 0;      // under the limits the intent has now, and to the name it has now
    let file = null; try { file = await keepFile(site, by, r.bytes, limited); } catch (e) { file = null; }
    if (!file) return fail(kind === 'video' ? Sx('SayTheVideoWasMadeButCouldNotBeKept', "The video was made but could not be kept") : Sx('SayThePictureWasMadeButCouldNotBeKept', "The picture was made but could not be kept"));
    let took = []; try { took = tally(f, { used: null, price: null }, [{ kind, use, price: r.model === model ? price : null }]); } catch (e) { log('[ai] what a ' + what + ' for #' + p.hashtag + ' took could not be worked out: ' + e.message); }
    // the title is the member's own words, written by the model's entity: a reference in them stays words
    const ok = { marks: new Set(), settings: new Set(), intents: new Set() };
    const head = (await protocol(words.split('\n')[0].slice(0, 140), ok, { left: 0 })).replace(/\n/g, ' ').trim() || (kind === 'video' ? Sx('SayAVideo', "A video") : Sx('SayAPicture', "A picture"));
    const ask = peopleLines(me, h, limited, m), billed = await billedOf(p.id).catch(() => []);
    const full = [head, '@' + file.handle, stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', ask, keep.join('\n'), ...took, ...billed.map(u => '@' + u.handle + ' ' + BILLED)].filter(x => x && x.trim()).join('\n');
    const base = pub.intentTag(head, head).base;
    let done = null;
    for (let turn = 0; !done; turn++) {
      try { done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(q, base) }); }      // a limited reply is named at random, as a limited intent is: its hashtag tells nothing of its words
      catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
    }
    stopMemo.delete(me.id); last.set(k, { ok: true, at: Date.now(), intent: done.hashtag, ideas: 0, shaped: true, pictures: kind === 'image' ? 1 : undefined, videos: kind === 'video' ? 1 : undefined });
    log('[ai] @' + by.handle + ' made a ' + what + ' for #' + p.hashtag + ' as #' + done.hashtag + (limited ? ', keeping its ' + keep.length + ' limits' : '') + ', asked by member ' + me.id);
    return done;
  }

  // Translation: a member who has connected an AI app has an intent put into another language by it, with their own key.
  // Mench pays for no AI: a member with no app connected is not offered it. The translation is published like an answer,
  // by the version that made it, so everyone can read it and nobody pays for the same one twice: it replies to the intent,
  // references @Translation, names the member who asked, references its language (English is assumed, as on any intent),
  // and ends with the tokens it took and their cost.
  const TRANSLATION = 'translation';
  async function mine(me) {
    if (!me) return [];
    const out = [];
    for (const a of await apps()) if (a.service && await held(q, me, a.id)) out.push(a);
    return out;
  }
  async function translationsOf(intentId) {
    const L = await pub.languages(q);
    const rows = await q(`SELECT t.id, t.hashtag, t.creator, cu.handle AS by, cu.name AS byname,
        (SELECT array_agg(l.entity_in) FROM mench.links l WHERE l.intent_in = t.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL) AS refs
      FROM mench.links r JOIN mench.intents t ON t.id = r.intent_in JOIN mench.entities cu ON cu.id = t.creator
      WHERE r.intent_out = $1 AND r.type = $2 AND r.entity_in IS NULL AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = t.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL)
      ORDER BY t.id`, [intentId, REPLY, (await idsOf(q, [TRANSLATION]))[TRANSLATION] || 0]);
    return rows.map(r => { const lang = (r.refs || []).map(N).map(id => L.byId.get(id)).find(Boolean); return { hashtag: r.hashtag, by: { handle: r.by, name: r.byname || r.by }, lang: lang ? { handle: lang.handle, name: lang.name, code: lang.code } : { handle: 'English', name: Sx('SayEnglish', "{English}"), code: 'en' } }; });
  }
  async function translate(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const L = await pub.languages(q), want = String(body.to || '').replace(/^@/, '').toLowerCase();
    const to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) throw new Say(Sx('SayChooseALanguageToTranslateInto', "Choose a language to translate into"));
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${OPEN.replace('$L', '$2')}) AS open FROM mench.intents p WHERE lower(p.hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, ''), LIMITS]);
    if (!p || (!p.open && N(p.creator) !== me.id)) throw new Say(Sx('SayThatIntentDoesNotExist', "That {intent} does not exist"));
    if (!p.open) throw new Say(Sx('SayALimitedIntentIsNotTranslatedItsTranslationW04tk', "A limited {intent} is not translated: its translation would be open to everyone"));
    const had = (await translationsOf(p.id)).find(t => t.lang.handle.toLowerCase() === to.handle.toLowerCase());
    if (had) return { ok: true, hashtag: had.hashtag, existing: true };
    const own = (await q(`SELECT entity_in FROM mench.links WHERE intent_in = $1 AND entity_in IS NOT NULL AND entity_out IS NULL AND intent_out IS NULL`, [p.id])).map(r => N(r.entity_in)).filter(id => L.ids.has(id));
    if ((own.length ? own.includes(to.id) : to.code === 'en')) throw new Say(Sx('SayIsAlreadyIn7zx0', "#{} is already in {}", p.hashtag, to.name));
    const connected = await mine(me);
    if (!connected.length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstTranslati3wqm', "Connect {an AI model} with your own key first: translations are made with it"));
    const app = connected.find(a => a.handle.toLowerCase() === String(body.app || '').replace(/^@/, '').toLowerCase()) || connected[0];
    const h = await held(q, me, app.id);
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    if (!asked(me.id, HOUR.answers)) throw new Say(Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl59xk', "That is a lot of questions in one hour. Try again a little later"));
    { const set = await harnessOf(me), b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') throw new Say(await spentSays(b)); }      // a budget that is spent stops a translation too
    const model = await latest(me, app, h), m = await marks();
    const names = await pub.lookup(q, [p.body], []), langLines = new Set([...L.byId.values()].map(x => '@' + x.handle.toLowerCase()));
    const source = pub.named(String(p.body || ''), names).split('\n').filter(line => !langLines.has(line.trim().toLowerCase())).join('\n').trim().slice(0, 12000);
    // Guardrails (guard.js): the intent's words are sent to a model, so the member's rules hold here too. A stand-in is put back in the translation.
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(source, g.set.never) : '';
    if (barred) throw new Say(harness.neverSays(app.service.who, barred, g.field('never')));
    const asks = skill.both('TranslateANoteFaithfully', { ai: app.name, model, language: to.name, member: me.handle, intent: p.hashtag, words: g.mask.out(source) });
    let got = null; try { got = await askWhole(app.service, h.key, model, asks.system, [{ text: asks.text }]); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    if (got.error) throw new Say(got.error);
    if (got.short) throw new Say(Sx('SayTheTranslationBrokeOffBeforeItsEndSoNothingW924g', "The translation broke off before its end, so nothing was written. Try again, or choose another {model}"));
    const plan = g.mask.on ? g.mask.backIn(planOf(got.text)) : planOf(got.text);
    if (!plan.title) throw new Say(Sx('SaySentBackAnEmptyTranslation7ku1', "{} sent back an empty translation", app.service.who));
    let text = '';
    try { const j = JSON.parse(String(got.text).slice(String(got.text).indexOf('{'), String(got.text).lastIndexOf('}') + 1)); text = String(j.text || '').replace(/\r/g, '').trim().slice(0, 15000); } catch (e) { text = plan.summary; }
    // what it may point to: what the intent itself points to (its references are its own, carried into the translation)
    const f = await fields(), quiet = [f.input, f.output, f.cached, f.wrote, f.inPrice, f.outPrice, f.cachedPrice, f.writePrice, f.image, f.video, f.imgPrice, f.vidPrice, ...f.costs].filter(Boolean).map(x => N(x.id));
    const theirs = (await q(`SELECT intent_out FROM mench.links WHERE intent_in = $1 AND intent_out IS NOT NULL`, [p.id])).map(r => N(r.intent_out));
    const marksOf = new Set(await q(`SELECT DISTINCT type FROM mench.links WHERE intent_in = $1 AND entity_out IS NULL`, [p.id]).then(rs => rs.map(r => m.mark(N(r.type))).filter(Boolean)));
    for (const id of AI_LINKS) if (m.mark(id)) marksOf.add(m.mark(id));
    const ok = { marks: marksOf, settings: new Set([...await settings(), ...quiet, ...L.ids]), intents: new Set(theirs) };
    const head = (await protocol(plan.title, ok, { left: 0 })).replace(/\n/g, ' '), said = await protocol(text, ok, { left: 40 });
    const by = await modelEntity(site, app, model, h.key), price = await priceOf(f, by.id);
    const took = got.used ? tally(f, { used: got.used, price }, []) : [];
    const tid = (await idsOf(q, [TRANSLATION]))[TRANSLATION], [t] = tid ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [tid]) : [];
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
  // guardrails. What it made is kept as an intent by the version that made it, limited as the conversation is (`limits`: the lines
  // that limit it, such as ;@ and the connection), so whoever reads the conversation reads it too and nobody pays for the same
  // one twice; it names the member who asked and ends with what it took.
  // `refs`: handles the intent references (what it is: @ConversationSummary, @Translation, a language). No @handle or
  // #hashtag the model writes becomes a link. { text, hashtag, by: { handle, name } }
  // (`model`: the version to ask, where the caller has one, else the one the app answers with; `may`: the count this use is
  // taken from, where it is not one of the member's questions of the hour; `title` may be made from what came back)
  // (`more`: further lines of references the caller knows are sound, each an entity of the ledger with what the intent says of it:
  // what a reading of Genie AI's was asked, the skill it went by, the intent it goes on from. Made by the caller, never by the model)
  async function aside(site, me, { title, system, text, refs = [], limits = [], more = [], language = 'en', app: want = '', model: wanted = '', may = null, reshape = null, words = false }) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const connected = await mine(me);
    if (!connected.length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const app = connected.find(a => a.handle.toLowerCase() === String(want || '').replace(/^@/, '').toLowerCase()) || connected[0];
    const h = await held(q, me, app.id);
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    if (!(may ? may() : asked(me.id, HOUR.answers))) throw new Say(manySays());
    { const set = await harnessOf(me), b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') throw new Say(await spentSays(b)); }
    const model = wanted || await latest(me, app, h);
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(text, g.set.never) : '';
    if (barred) throw new Say(harness.neverSays(app.service.who, barred, g.field('never')));
    let got = null; try { got = await askWhole(app.service, h.key, model, system, [{ text: g.mask.out(String(text).slice(0, 60000)) }], words ? { words } : {}); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    // what came to nothing is paid for as well: written down at the AI itself, since no intent holds it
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
  // What one use of an AI made and took, kept as an intent by the version that did it: its title, its words, what it is
  // (`refs`), who asked, the lines that limit it, and what it took on lines of their own, so it is counted as any answer
  // is. { hashtag, id, by: { handle, name } }
  async function kept(site, me, { app, h, model, got, title, body, refs = [], limits = [], more = [], language = 'en' }) {
    const m = await marks(), f = await fields(), by = await modelEntity(site, app, model, h.key), price = await priceOf(f, by.id);
    const took = got && got.used ? tally(f, { used: got.used, price }, []) : [];
    const none = { marks: new Set(), settings: new Set(), intents: new Set() };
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
    const fid = (await idsOf(q, [key]))[key], [fu] = fid ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [fid]) : [];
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

  // One answer in a conversation a messaging connection carries on (apps/3541686.messaging.js; one of its member's agents answers a WhatsApp
  // number). Asked of the model that answers as the agent (apps/7694826.js), with that member's own key: Mench pays for none.
  // Nothing is published here: the answer is handed back with the model's own entity and the lines that say as which agent, who asked and
  // what it took, and whoever sends it writes it as an intent of the thread it answers.
  //   { text, by: { id, handle, name }, model, app: { handle, name }, lines } or { error }
  const talked = often();                                    // answers an hour for one member's assistant: a loop, or a flood, does not run a key dry
  async function converse(site, me, { agent, system, text }) {
    if (!me || !me.id) return { error: Sx('SayNoMemberToAskFor', "No {member} to ask for") };
    const chosen = await agents.modelOf(me, agent), app = chosen ? chosen.app : null;
    if (!app) return { error: Sx('SayTheAIModelTheAssistantAnswersWithIsNotConnec3yh0', "The {AI model} the assistant answers with is not connected with its {member}'s own key any more"), gone: true };
    const h = await held(q, me, app.id);
    if (!h) return { error: Sx('SayTheAIModelTheAssistantAnswersWithIsNotConnec3yh0', "The {AI model} the assistant answers with is not connected with its {member}'s own key any more"), gone: true };
    if (!talked(me.id, HOUR.talks)) return { error: Sx('SayTheAssistantHasAnsweredTimesInTheLastHourItR8czo', "The assistant has answered {} times in the last hour: it rests until the hour is over", HOUR.talks), rest: true };
    { const past = await agentPast(agent); if (past) return { error: past, rest: true }; }      // what its maker lets it cost is reached
    { const set = await harnessOf(me), b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') return { error: await spentSays(b), rest: true }; }      // a budget that is spent rests the assistant too
    const model = chosen.model || await latest(me, app, h);
    // Guardrails (guard.js): the conversation is sent to a model, and its answer goes out to someone. A message that holds
    // a word its member never sends is not sent to the AI; what they mask is masked both ways; and an answer that holds
    // a word they never want in one is not sent on, though what it took is counted (`held`: the lines say so).
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(String(text || ''), g.set.never) : '';
    if (barred) return { error: harness.neverSays(app.service.who, barred, g.field('never')), guard: true };
    let got = null; try { got = await askWhole(app.service, h.key, model, g.mask.out(String(system || '')), [{ text: g.mask.out(String(text || '')) }]); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    if (!got || got.error || !String(got.text || '').trim()) return { error: (got && got.error) || Sx('SaySentBackNothing9ia0', "{} sent back nothing", app.service.who) };
    got.text = g.mask.back(String(got.text));
    const kept = g.set.neverAnswer.length ? guardRules.holds(got.text, g.set.neverAnswer) : '';      // (not `held`: that is the function that reads the member's key, asked above)
    const by = await modelEntity(site, app, model, h.key), f = await fields(), price = await priceOf(f, by.id);
    const [asker] = await q(`SELECT handle FROM mench.entities WHERE id = $1`, [me.id]);
    const what = guard.masked(g.set, g.mask.counts());
    const lines = ['@' + agent.handle, ...(asker ? ['@' + asker.handle + ' ' + ASKED] : []), ...(got.used ? tally(f, { used: got.used, price }, []) : []),
      ...(what && g.set.entities.mask ? ['@' + g.set.entities.mask.handle + ' ' + harness.maskSays(app.service.who, what)] : []), ...(kept && g.set.entities.neverAnswer ? ['@' + g.set.entities.neverAnswer.handle + ' ' + harness.heldLine(kept)] : [])];
    log('[ai] @' + by.handle + ' answered in a conversation of member ' + me.id + "'s assistant" + (got.used ? ': ' + got.used.input + ' tokens in, ' + got.used.output + ' out' : '') + (kept ? '; held back by a rule of theirs' : ''));
    if (kept) return { error: harness.heldTalk(kept, g.field('neverAnswer')), guard: true, held: true, by: { id: by.id, handle: by.handle, name: model }, model, app: { handle: app.handle, name: app.name }, lines };
    return { text: String(got.text).trim(), by: { id: by.id, handle: by.handle, name: model }, model, app: { handle: app.handle, name: app.name }, lines };
  }

  /* ---------- an intent read before it is published ----------
     "Any intent on Mench would first be deciphered using one of the AI agents that's connected... at the same stage that
     we're checking for the hashtag... Not only we check for the hashtag, but we also decipher all the other entities and
     intents that might be referenced in the text... decipher the photo and understand the 8 models, create them if
     necessary, or suggest that. And then by the time I send it to all the AIs, already the sequence of those 8 entities
     could be referenced directly."
     So when a new intent is named (the first press of Publish), one AI app its writer connected reads the draft and what
     it shows, on the writer's own key, and names the particular things in it: products, companies, people, places.
     Each is looked up on the ledger: a thing under @RankedThings of the same name, an entity of that handle or name, an
     intent of that hashtag. The writer is shown what was found and what is not on Mench yet, and chooses; what they
     choose is referenced in the intent as it is published, and a thing not there yet is made an entity first (thingsMade,
     as a ranking makes its things: so the ranking that follows finds the very same entities, and every model is handed
     the same handles from the start).
     Who reads: whoever does the writer's AI feature for it (apps/3895805.js), with nobody chosen the lowest cost of their
     models that is good enough. Never read: a limited intent, a draft that holds a word its writer never sends, a
     draft once their budget is spent, and more than 60 drafts an hour. Nothing is written by the reading itself. */
  const draftsRead = often(), lastRead = new Map();      // drafts read in the last hour, by member; and what the last one of each member found (ten minutes), so what they choose is made by the model that read it
  async function readDraft(site, me, { text }) {
    const none = why => ({ ok: true, none: why, things: [], intents: [] });
    if (!me || !me.id || me.viaKey || me.viaLoop) return none('member');
    const words = pub.clean(String(text || '')).slice(0, 20000);
    if (words.trim().length < 12) return none('short');
    const connected = await mine(me);
    if (!connected.length) return none('app');
    if (!(await features.doerOf(me, featuresOf.BORN.refs).catch(() => null))) return none('off');      // the member's AI feature @IntentReferenceSuggestion (apps/3895805.js): no draft is read until they turn it on
    const parsed = await pub.parse(q, words);
    if (pub.isLimited(parsed)) return none('limited');
    const g = await guardOf(me);
    if (g.set.never.length && guardRules.holds(words, g.set.never)) return none('guard');
    const set = await harnessOf(me), f = await fields();
    { const b = await budgetOf(me, f, set); if (b.state === 'spent' && set.over === 'stop') return none('budget'); }
    if (!draftsRead(me.id, HOUR.drafts)) return none('rest');
    // what the draft references already: the files it shows, and the entities it names
    const handles = [...new Set([...words.matchAll(/(?:^|[^A-Za-z0-9_])@([A-Za-z0-9]{1,80})/g)].map(m => m[1].toLowerCase()))];
    const refs = handles.length ? await q(`SELECT id, handle, name FROM mench.entities WHERE lower(handle) = ANY($1)`, [handles]) : [];
    const fileMap = await filesAmong(refs.map(u => N(u.id))), files = refs.filter(u => fileMap.has(N(u.id))).map(u => fileMap.get(N(u.id))).slice(0, 6);
    const d = await featureDoer(me, featuresOf.BORN.refs, { chars: words.length, files: files.length, videos: files.filter(x => x.kind === 'video').length }); if (!d) return none('app');
    const { app, h } = d, model = h.model;
    const shown = await seeable(app.service, h.key, files, 6);
    const asks = skill.both('FindWhatADraftNames', { ...sized(), words: g.mask.out(pub.named(words, await pub.lookup(q, [words], []))), files: shown.said.join('\n') });
    let got = null; try { got = await app.service.ask(h.key, model, asks.system, [{ text: asks.text }, ...shown.parts]); } catch (e) { got = null; }
    if (!got || got.error || !String(got.text || '').trim()) { log('[ai] a draft of member ' + me.id + ' was not read by @' + app.handle + ' (' + model + '): ' + String((got && got.error) || 'no answer').slice(0, 160)); return none('answer'); }
    const raw = g.mask.back(String(got.text)), named = ranking.thingsOf(raw);
    const by = await modelEntity(site, app, model, h.key);
    // each thing, looked up: the entity of that name (things.js), and an intent of that hashtag
    const keys = named.map(t => ranking.key(t.name)), has = things ? await things.pick(named, { me, never: new Set([...await noNames(), ...refs.map(u => N(u.id))]), people: 'any' }) : [];
    const intents = keys.length ? await q(`SELECT p.hashtag, ${pub.TITLE ? pub.TITLE('p.body') : "split_part(p.body, E'\\n', 1)"} AS title FROM mench.intents p WHERE lower(p.hashtag) = ANY($1) AND ${OPEN.replace('$L', '$2')} LIMIT 12`, [keys, LIMITS]).catch(() => []) : [];
    const out = named.map((t, i) => ({ t, u: has[i] })).filter(({ t }) => !refs.some(u => ranking.key(u.handle) === ranking.key(t.name) || ranking.key(u.name) === ranking.key(t.name)))
      .map(({ t, u }) => ({ name: t.name, about: t.about, facts: t.facts, handle: u ? u.handle : ranking.handleFor(t.name), found: u ? { handle: u.handle, name: u.name, thing: !!u.kind } : null }));
    if (lastRead.size > 3000) lastRead.clear();
    lastRead.set(me.id, { at: Date.now(), by, site: site.id, things: out });
    // what the reading took is kept as an intent by the version that read, which only its member opens: counted in their
    // budgets as any answer is
    try {
      const fid = (await idsOf(q, [featuresOf.BORN.refs]))[featuresOf.BORN.refs], [fu] = fid ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [fid]) : [], alone = await forAlone(me);
      if (fu && alone) await kept(site, me, { app, h, model, got, title: out.length ? Sx('SayNamedInADraft5oyv', "Named in {a draft}: {}", out.slice(0, 4).map(t => t.name).join(', ')) : Sx('SayNothingToReferenceWasNamedInADraft', "Nothing to reference was named in {a draft}"),
        body: out.map(t => t.name + (t.found ? ' (' + t.found.handle + ')' : '')).join('\n'), refs: [fu.handle], limits: [alone] });
    } catch (e) { log('[ai] what reading a draft of member ' + me.id + ' took was not kept: ' + String(e && e.message || e).slice(0, 160)); }
    log('[ai] @' + by.handle + ' read a draft of member ' + me.id + ': ' + out.length + ' things named, ' + out.filter(t => t.found).length + ' on the ledger' + (files.length ? ', ' + files.length + ' files shown' : '') + (got.used ? '; ' + got.used.input + ' tokens in, ' + got.used.output + ' out' : ''));
    // `rank`: @AIRanking, by its name today. Where the draft references it every thing it names is one to rank, and each is
    // ticked: the reference says so, as it does once the intent is published, and the model that reads is not asked what the intent
    // is for
    const rankApp = (await apps()).find(a => a.rank);
    return { ok: true, by: { handle: by.handle, name: await titleOf(app, model), app: app.handle }, rank: rankApp ? rankApp.handle : '', things: out, intents: intents.map(x => ({ hashtag: x.hashtag, title: String(x.title || '').slice(0, 120) })),
      used: got.used ? { input: got.used.input, output: got.used.output } : null };
  }
  /* A hashtag suggested for an intent before it is published (apps/3895805.js). Asked as the writer leaves the words
     (page/composer.js), where the member's AI feature @IntentHashtagSuggestion is on: of whoever they chose for it, or the
     lowest cost of their models, with their own key. Its words alone are sent, masked as their guardrails say. Never for a
     limited intent (it is named at random), a draft that holds a word its writer never sends, once their budget is spent, and
     more than 60 an hour.
     What was suggested is kept as an intent by the version that suggested it, which only its member opens, with what it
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
    const fid = (await idsOf(q, [featuresOf.BORN.hashtag]))[featuresOf.BORN.hashtag], [fu] = fid ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [fid]) : [];
    const alone = await forAlone(me);
    if (!fu || !alone) return none('off');
    let found = null, made = null;
    try {
      made = await aside(site, me, { app: d.app.handle, model: d.h.model, may: () => draftsNamed(me.id, HOUR.named), ...featuresOf.askTag(pub.named(words, await pub.lookup(q, [words], [])).slice(0, 12000)), refs: [fu.handle], limits: [alone],
        reshape: raw => { found = featuresOf.suggestionOf(raw); return found ? found.intent || found.hashtag : ''; },
        title: () => Sx('SayHashtagSuggestedForADraft9434', "{Hashtag} suggested for {a draft}: {}", found.hashtag) });
    } catch (e) {
      if (!(e instanceof Say)) throw e;
      log('[ai] no hashtag was suggested for a draft of member ' + me.id + ' by @' + d.app.handle + ' (' + d.h.model + '): ' + String(e.message).slice(0, 160));
      return none('answer');
    }
    return { ok: true, hashtag: await pub.freeTag(q, found.hashtag), intent: found.intent, by: { handle: made.by.handle, name: await titleOf(d.app, d.h.model).catch(() => made.by.name) }, kept: made.hashtag };
  }
  // What the writer chose of the last reading: each is an entity to reference. One on the ledger already is handed back as
  // it is; one that is not is made, by the model that read the draft, under @RankedThings, found again by its name where
  // somebody made it meanwhile. Only what that reading named can be asked for. { handles, made }
  async function draftThings(site, me, { names }) {
    const last = me && lastRead.get(me.id);
    if (!last || Date.now() - last.at > 1800000) throw new Say(Sx('SayThatReadingIsNoLongerHerePressPublishAgainTo1bul', "That reading is no longer here. Press {[Publish]} again to read the {intent} afresh"));
    const want = new Set((Array.isArray(names) ? names : []).slice(0, 40).map(n => ranking.key(n))), chosen = last.things.filter(t => want.has(ranking.key(t.name)));
    if (!chosen.length) return { ok: true, handles: [], made: 0 };
    const fresh = chosen.filter(t => !t.found);
    const done = fresh.length ? await thingsMade(site, me, last.by, null, fresh.map(t => ({ name: t.name, about: t.about, facts: t.facts, handle: '' }))) : { things: [], made: 0 };
    if (!done) throw new Say(Sx('SayThingsCannotBePutOnThisLedgerYet', "Things cannot be put on this {ledger} yet"));
    const made = new Map(done.things.map(t => [ranking.key(t.name), t.handle]));
    const handles = chosen.map(t => t.found ? t.found.handle : made.get(ranking.key(t.name))).filter(Boolean);
    if (done.made) log('[ai] @' + last.by.handle + ' put ' + done.made + ' things a draft of member ' + me.id + ' names on the ledger: ' + done.things.filter(t => t.made).map(t => '@' + t.handle).join(', '));
    return { ok: true, handles: [...new Set(handles)], made: done.made };
  }

  /* ---------- the connections line (acts.js, lineFor) ----------
     "Every time I send an AI a message, how can I make sure that, in maybe a one-liner overview, they know all the
     connections that I have and what they can do with it (given the permission settings that they have)? ... The context
     provider has to make sure those are included." He then chose, in a form: the line on every answer to an intent he writes
     signed in; that an answer may act through a connection the intent does not name; that it says what is missing; the
     same line for apps outside Mench; a space's connections and AI keys marked as the space's; a switch in AI Settings.
       when        an intent its member wrote signed in on the site: never a loop's run, a key's or an agent's intent (they act
                   through no connection either). Not where they chose Nothing for @AIActions, nor with the line switched
                   off (@AIConnectionsLine)
       spaces       the spaces the intent names, of those its writer belongs to: their connections stand first, marked, and
                   the AI keys shared with them are said
       alone       the intent is its writer's alone to read: only then may a connection it does not name be opened
       outside     for an app outside Mench (Context Server), which decides by its own switch: said as what is connected
     { text, n, chars, list } or null. No model is asked, and nothing of a credential is read. */
  const linesKept = new Map();                               // member, spaces, who reads, what their settings say → the line, kept twenty seconds: an intent asked of forty versions reads it once
  async function connectionsLine({ me, spaces = [], alone = false, outside = false, among = null }) {      // among: the connections an agent may use, where its maker chose them
    if (!acts || typeof acts.lineFor !== 'function' || !me || !me.id) return null;
    if (!outside && (me.viaKey || me.viaLoop)) return null;
    const set = await harnessOf(me);
    if (!outside && (!set.line || set.actions === 'off')) return null;
    const key = [me.id, spaces.map(t => N(t.id)).sort().join('.'), alone ? 1 : 0, outside ? 1 : 0, set.actions, among ? [...among].sort().join('.') || '-' : ''].join(':'), had = linesKept.get(key);
    if (had && Date.now() - had.at < 20000) return had.line;
    const keep = line => { if (linesKept.size > 2000) linesKept.clear(); linesKept.set(key, { at: Date.now(), line }); return line; };
    // the AI keys shared with a space the intent names: an answer for the space may be paid by one of them
    const keys = [];
    if (spaces.length) try { for (const [, c] of await sharedFor(me, spaces.map(t => ({ id: N(t.id), handle: t.handle, name: t.name || t.handle })))) { const app = (await apps()).find(a => a.id === N(c.app !== undefined ? c.app : 0)) || null; keys.push(Sx('SaySharedByWithTheSpace97yq', "{} (shared by @{} with the {space} @{})", app ? app.name : c.name, c.shared.owner.handle, c.shared.space.handle)); } } catch (e) { /* said without them */ }
    const line = await acts.lineFor(me, { spaces, readOnly: set.actions === 'read', reads: !!alone, outside, keys, among });
    if (!line) return keep(null);
    return keep({ text: line.text, n: line.n, chars: line.chars, list: line.list.map(c => ({ handle: c.handle, name: c.name, service: c.service, space: c.space || undefined, own: c.own, reads: c.reads.length, proposes: c.proposes.length })), keys: keys.length });
  }

  /* ---------- What an intent would be answered with (sendpreview.js) ----------
     Before an intent that asks an AI is published its writer sees who would answer, what each would be told and what that is
     taken to cost. What follows reads the ledger as publishing the draft would have it answered, and stops there: no model is asked, no token is spent, and nothing is
     written, not even what the page shows of an app (`last`). A draft has no links yet, so what it references is read
     from its words (pub.parse), as publishing reads them.
       who answers    as wakeApps chooses for an intent a person writes signed in on the site: the AI apps and versions it
                      references, every app where it asks for all of them, the member's Default AI, the model @Auto
                      chooses, an agent of theirs, and the AI whose intent it replies to; then what the member's own rules
                      hold back (their budgets, the most models for one intent, a limit on an app or a model, the most one
                      answer may cost, a word they never send). A team, a workflow and a ranking choose as they run: the
                      intent is said to set them off, and nothing is costed for it
       what is sent   the parts answerNow puts a question together from, each with its size, and what of each entity */
  async function previewDraft(site, me, body) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const words = pub.clean(String((body && body.text) || '')).slice(0, 20000);
    const blank = { ok: true, asks: [], held: [], more: [], runs: [], parts: [], context: [], stop: '' };
    if (!words.trim()) return { ...blank, none: true };
    const theirs = body && body.public === true ? [] : await readers.due(words, me);      // a reply that does not say who reads it is read by whoever reads the intent it answers
    const parsed = await pub.parse(q, theirs.length ? words + '\n' + theirs.map(x => x.line).join('\n') : words), t = await pub.types(q), all = await apps(), flag = a => ({ handle: a.handle, name: a.name, cover: a.cover || '' });
    const d = previewRules.refsOf(parsed, { mention: t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), replies: talks.ANSWERS, asking: ASKING, next: NEXT, limits: LIMITS, work: givenTo.TYPES() });
    // the entities it asks: those it names, and the writers of the intents it replies to (unless its writer chose that a reply asks only what it references)
    const refs = [...d.mentions], replied = [];
    for (const r of d.asking.length ? await q(`SELECT DISTINCT creator FROM mench.intents WHERE id = ANY($1::bigint[])`, [d.asking]) : []) if (!refs.includes(N(r.creator))) { refs.push(N(r.creator)); replied.push(N(r.creator)); }
    const inDraft = ((parsed && parsed.refs) || []).filter(r => r && r.sign === '@' && !r.creates && r.node).map(r => ({ entity_in: N(r.node.id), value: r.value || '' })), set = await harnessOf(me, { rows: inDraft }), f = await fields();      // the entities it references, in its order: what it says of a setting itself holds over its writer's own
    if (await tellsAI(refs)) return { ...blank, none: true };       // a skill asks nobody
    let followUps = true;
    if (replied.length && !set.followUps) { followUps = false; for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; }
    // what the AI commands it references ask of the model that answers (askedBy, read from the words)
    const asks = commands.read(all.filter(a => a.command && refs.includes(a.id)), inDraft);
    // what it sets off that chooses as it runs (a team, a workflow, a ranking), and what it asks for besides an answer
    const flowApp = all.find(a => a.flow), runs = all.filter(a => refs.includes(a.id) && (a.team || a.flow || a.rank)).map(flag);
    if (flowApp && d.asking.length && !runs.some(x => x.handle === flowApp.handle)) {      // a reply to a workflow of its writer's sets off a run
      const [w] = await q(`SELECT 1 AS n FROM mench.intents o JOIN mench.links k ON k.intent_in = o.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '' WHERE o.id = ANY($1::bigint[]) AND o.creator = $2 LIMIT 1`, [d.asking, me.id, flowApp.id]);
      if (w) runs.push(flag(flowApp)); }
    const more = all.filter(a => refs.includes(a.id) && (a.batch || a.sandbox || a.makes || a.asks === 'review' || a.asks === 'consensus')).map(flag);
    // which models, as wakeApps reads them
    const named = refs.length ? await asNow(await q(`SELECT u.id, u.handle, coalesce(nullif(lu.value, ''), u.name) AS name, lv.entity_in AS app FROM mench.links lu JOIN mench.entities u ON u.id = lu.entity_out JOIN mench.entities v ON v.id = lu.entity_in
      JOIN mench.links lv ON lv.entity_out = v.id AND lv.type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE lu.type = $3 AND lu.entity_out = ANY($1) AND lv.entity_in = ANY($2) AND ${BORN('v')} LIKE '%versions' AND lu.intent_in IS NULL AND lu.intent_out IS NULL`, [refs, all.map(a => a.id), INCLUDE]), all) : [];
    const want = new Map(), how = new Map(), unasked = [];
    const add = (appId, model, why) => { if (!want.has(appId)) want.set(appId, new Set()); want.get(appId).add(model); if (!how.has(appId + ':' + model)) how.set(appId + ':' + model, why); };
    const drop = () => { for (const v of named) if (replied.includes(N(v.id))) { const s0 = want.get(N(v.app)); if (s0) { s0.delete(String(v.name)); if (!s0.size) want.delete(N(v.app)); } } replied.length = 0; };
    const say = (handle, why) => { if (!unasked.some(x => x.handle === handle)) unasked.push({ handle, why }); };
    const each = all.some(a => a.every && refs.includes(a.id)), everyone = refs.includes(ALL);
    for (const a of all) if (a.service) { if (refs.includes(a.id) || everyone) add(a.id, LATEST, refs.includes(a.id) ? (replied.includes(a.id) ? 'reply' : 'named') : 'every'); if (each) add(a.id, EACH, 'every'); }
    for (const v of named) { add(N(v.app), String(v.name), replied.includes(N(v.id)) ? 'reply' : 'named');
      if (v.gone && refs.includes(N(v.id))) say(v.handle, Sx('SayItsMakerShutItDownAndAnswersInItsPlace0pfk', "its maker shut it down, and {} answers in its place", v.by || (all.find(a => a.id === N(v.app)) || { name: '' }).name)); }
    { const dfltApp = all.find(a => a.dflt && refs.includes(a.id));
      if (dfltApp) { const dv = await features.defaultOf(me).catch(() => null);
        if (dv) add(dv.app.id, dv.model || LATEST, 'default'); else say(dfltApp.handle, Sx('SayYouHaveNoDefaultAIModelYetConnectAnAIModelWi36jw', "You have no default {AI model} yet: connect {an AI model} with your own key and it becomes your default")); } }
    if (all.some(a => (a.asks === 'review' || a.asks === 'consensus') && refs.includes(a.id))) { drop(); if (!want.size) { const dv = await features.defaultOf(me).catch(() => null); if (dv) add(dv.app.id, dv.model || LATEST, 'default'); } }
    let agent = null;
    { const made = await agents.usable(me).catch(() => []);
      let ag = made.find(a => refs.includes(a.id)) || null;
      if (!ag && made.length && d.asking.length && followUps) { const [r] = await q(`SELECT m.entity_in FROM mench.links m WHERE m.intent_in = ANY($1::bigint[]) AND m.entity_in = ANY($2::bigint[]) AND m.entity_out IS NULL AND m.intent_out IS NULL ORDER BY m.id LIMIT 1`, [[...d.asking, ...await wholesOf(d.asking, true)], made.map(a => a.id)]); ag = r ? made.find(a => a.id === N(r.entity_in)) || null : null; }
      if (ag) { const dv = await agentDoer(me, ag).catch(() => null);
        if (!refs.includes(ag.id) || replied.length) drop();
        if (dv) { add(dv.app.id, dv.model || LATEST, 'agent'); agent = ag; }
        else say(ag.handle, Sx('SayHasNoModelToAnswerWithConnectAnAIModelWithYo8qdr', "@{} has no {model} to answer with: connect {an AI model} with your own key first", ag.handle)); }
      // a command with no AI beside it: the writer's Default AI, as wakeApps has it
      if (!ag && !want.size && commands.alone(all, d.mentions)) { const others = [...d.mentions, ...replied].filter(id => !all.some(a => a.id === id));
        const theirs = (await writersOf(others, all).catch(() => [])).length > 0 || (agentsOut ? (await agentsOut.agentsAmong(me, others).catch(() => [])).length > 0 : false), dv = theirs ? null : await features.defaultOf(me).catch(() => null);
        if (dv) add(dv.app.id, dv.model || LATEST, 'default'); } }
    // a key shared with a space the draft names stands in for its writer's own, for the apps it covers
    const spaces = d.entities.length ? await spacesAmong(me, d.entities) : []; for (const t of (agent && agent.spaces) || []) if (!spaces.some(w => w.id === t.id)) spaces.push(t);
    const shared = await sharedFor(me, spaces), heldX = async appId => shared.get(N(appId)) || held(q, me, appId);
    // the writers of the intents it replies to (replies.js)
    const again = new Map();
    { const wrote = replied.length ? replying.plans(replied, await writersOf(replied, all).catch(() => [])) : [], reached = new Set(), missed = [];
      for (const w of wrote) { const app = all.find(a => a.id === w.app); if (!app || !app.service) continue;
        if (!(await heldX(app.id))) { missed.push({ w, app }); continue; }
        reached.add(w.id);
        if (w.how === 'version') { if (!again.has(app.id)) again.set(app.id, new Set()); again.get(app.id).add(w.model); }
        else if (w.how !== 'make' || !all.some(a => a.makes && refs.includes(a.id))) add(app.id, LATEST, 'reply'); }
      for (const { w, app } of missed) if (!reached.has(w.id)) say(w.handle, Sx('SayConnectWithYourOwnKeyAndItAnswersYourReply9kzz', "connect {} with your own key and it answers your {reply}", app.name)); }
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
    const out = { ...blank, held: unasked, more, runs };
    { const word = never ? never(text) : '';
      if (word) return { ...out, stop: harness.neverSays(ready[0] ? ready[0].app.service.who : auto ? auto.name : (runs[0] || more[0] || { name: '' }).name, word, g.field('never')) }; }
    if (set.maxModels && ready.length > set.maxModels) {
      const scores = new Map(); try { for (const c of await candidates(me, f, new Set(), shared)) scores.set(c.the.id + ':' + c.h.model, c.score === undefined ? null : c.score); } catch (e) { /* unscored: the order they were asked in */ }
      const cut = harness.most(ready, set.maxModels, r => scores.has(r.app.id + ':' + r.h.model) ? scores.get(r.app.id + ':' + r.h.model) : null), of = ready.length;
      ready = cut.kept;
      const field = (await titles([harness.BORN.maxModels]))[harness.BORN.maxModels] || '', f0 = (await idsOf(q, [harness.BORN.maxModels]))[harness.BORN.maxModels], [u] = f0 ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [f0]) : [];
      say(u ? u.handle : 'AIMaxModels', set.inIntent.maxModels ? Sx('SayOfTheModelsThisIntentAsksWouldAnswerTheBestS4aua', "{} of the {} {models} this {intent} asks would answer, the best scored among them: it says so itself ({}).", cut.kept.length, of, field) : Sx('SayOfTheModelsThisIntentAsksWouldAnswerTheBestS2if9', "{} of the {} {models} this {intent} asks would answer, the best scored among them: {} in your {profile} says so.", cut.kept.length, of, field));
    }
    if (asks.unread.length) return { ...out, stop: commands.unreadSays(asks.unread[0]) };      // a value one of its commands cannot be read by: nobody would be asked
    const b = await budgetOf(me, f, set);
    if (b.state === 'spent' && set.over === 'stop') return { ...out, stop: await spentSays(b) };
    // what the question is put together from
    const { them, tree, over, files } = await broughtBy(me, d), heard = await talkTold(null, over), aboveIds = new Set(over.ids);
    const above = heard.intents.map(n => ({ intent: n.hashtag, by: n.by, title: n.words.split('\n')[0].replace(/[@#]/g, '').slice(0, 120), short: n.short || undefined }));
    const book = agent ? await agents.notebookOf(me, agent).catch(() => null) : null, notebook = book && (await readers.tells(them, book.from)).size === book.from.length ? book : null, role = agent ? agentRules.roleText(agent, notebook) : '';
    // the entities it references, and what an answer would be told of each (context.js), and its member's connections
    const got = await context.of({ me, p: { id: 0 }, text, them, also: [...over.ids, ...tree.ids], over: over.ids, drafted: d.links, agent, depth: set.depth, skip: never ? x => !!never(x) : null }), lined = runs.length ? null : await lineFor(me, { them, spaces, agent, never });
    const tells = runs.length ? [] : askedSays(asks, (ready[0] || {}).app || { service: {} }, me);      // what its commands say to the model, by the first that would answer
    const parts = [
      ...(role ? [{ key: 'agent', chars: role.length, name: agent.name }] : []),
      { key: 'intent', chars: Math.min(text.length, 8000) },
      ...(above.length ? [{ key: 'above', chars: heard.chars, list: above, left: heard.left, closed: heard.intents.filter(n => n.hidden).length }] : []),      // (closed: named and not told, since somebody who will read the answer may not read it)
      ...(tree.intents ? [{ key: 'tree', chars: tree.text.length, n: tree.intents, closed: tree.intents - tree.ids.length }] : []),
      ...(got.text ? [{ key: 'context', chars: got.chars, n: got.intents }] : []),
      ...(lined ? [{ key: 'line', chars: lined.chars, n: lined.n }] : []),
      ...(tells.length ? [{ key: 'asks', chars: askedRule(tells, me).length, list: tells.map(x => x.name) }] : [])];
    // how heavy the rules take the intent to be, and what an answer is taken to cost: the estimate budgets are checked against (shapeOf), and one over every part listed here
    const s = shapeOf(me, text, { tree: tree.intents ? tree : null, files, thread: over.depth, through: false, extra: Math.min(got.chars, 60000) + (lined ? lined.chars : 0) + heard.chars, asks });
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
      const row = { app: flag(r.app), model: r.h.model, title, how: r.how, agent: r.how === 'agent' && agent ? { handle: agent.handle, name: agent.name } : undefined, shared: r.h.shared ? r.h.shared.space.name : undefined,
        tokens: { input: route.reads(price, est), output: route.writes(price, est) }, base: price && price.base, cost: route.costOf(price, est), stop: r.how === 'agent' && agent ? await agentPast(agent).catch(() => '') : '' };
      if (!row.stop && !r.h.shared && v) { const over = await overLimit(me, f, r.app.id, v.id).catch(() => null);
        if (over) { const B = harness.BORN, born = over.kind === 'app' ? B.appBudget : B.modelBudget; row.stop = harness.limitSays(over.kind === 'app' ? r.app.name : title, over.spent, over.cap, (await titles([born]))[born] || ''); } }
      if (!row.stop) { const cost0 = route.costOf(price, s.est), noted = !!set.inIntent.answer, own = r.h.shared ? (await harnessOf(r.h.shared.space)).answer : set.answer, cap = r.h.shared && noted ? Math.min(own || Infinity, set.answer) : own;
        if (cap && cost0 && cost0 > cap) row.stop = harness.capSays(title, cost0, cap, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '', noted && cap === set.answer); }
      list.push(row);
    }
    // what it is told of each entity it references: how much, and how many of its intents
    const said = got.entities.map(x => ({ handle: x.handle, name: x.name, tokens: previewRules.tokensOf(x.chars), intents: x.intents, of: x.of, asks: x.asks })), total = previewRules.sumOf(parts);
    // the connections line, where it is told: how many, how large, and which (theirs to see)
    const lineSaid = lined ? { n: lined.n, tokens: previewRules.tokensOf(lined.chars), list: lined.list, keys: lined.keys, opens: !them.open && them.who.length === 1 && them.who[0] === N(me.id) } : null;
    const { depths } = await context.known();                // how far the entities are followed, and the choices there are
    parts[0].tokens = Math.max(rulesTokens, ...list.map(r => r.base || 0));      // (the rules, and what the makers of these models add for their tools)
    return { ...out, depth: depths && { ...depths, now: set.depth }, line: lineSaid, asks: list, held: unasked, intent: note, parts, context: said, total: { tokens: Math.max(...list.map(r => r.tokens.input), list.length ? 0 : est.input), output: est.output, chars: total.chars }, weight: s.w.weight, most: ALLOWS.many };
  }

  /* ---------- @Batch: the batches in flight, and what is done when one comes back ----------
     A batch in flight is a link of the hidden type @BatchRun at its intent. The server looks at each once a minute
     (server.js, batchesDue): it asks the maker, with the member's own key, whether the batch has come back, which costs
     no tokens. When it has, the link is voided under the ledger's writer lock, so two servers never answer one batch
     twice, and the answer is written as any answer is, at the batch's price. One that failed, or did not come back
     within 26 hours, is let go and its member told on the app. */
  async function batchRuns() {
    const type = (await idsOf(q, [harness.BORN.batchRun]))[harness.BORN.batchRun]; if (!type) return [];
    return (await q(`SELECT l.id, l.entity_in AS member, l.intent_out AS intent, l.num AS app, l.value, c.domain, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE l.type = $1 AND l.entity_in IS NOT NULL AND l.intent_out IS NOT NULL AND l.intent_in IS NULL AND l.entity_out IS NULL ORDER BY l.id LIMIT 200`, [type]))
      .map(r => { const v = String(r.value || ''), i = v.lastIndexOf(' '), [id, mark = '', shut = ''] = (i > 0 ? v.slice(i + 1) : '').split('~'); return { shut: !!shut, link: N(r.id), member: N(r.member), intent: N(r.intent), app: N(r.app), model: i > 0 ? v.slice(0, i) : '', id, mark, site: N(r.domain), since: new Date(r.time).getTime() }; })
      .filter(r => r.model && /^[\w-]{3,200}$/.test(r.id));
  }
  // one batch looked at: 'answered', 'dropped', or '' while it is still away
  async function batchLook(site, me, run) {
    const app = (await apps()).find(a => a.id === run.app), k = me.id + ':' + run.app, who = (app && app.service && app.service.who) || (app ? app.name : Sx('SayItsMaker9rr0', "its maker"));
    const take = () => write(async wr => { const [still] = await wr(`SELECT id FROM mench.links WHERE id = $1`, [run.link]); if (!still) return false; await add(wr, site, me.id, VOID, { voids: run.link }); return true; });
    const drop = async why => { if (await take()) { last.set(k, { ok: false, at: Date.now(), error: harness.lostSays(who, why) });
      try { const type = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (type) await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_intent_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, type, me.id, run.intent, run.app, (String(run.model).replace(/\s+/g, '') + ' batch').slice(0, 200)]); } catch (e) { /* the member is told either way */ }
      log('[ai] the batch of member ' + me.id + ' at ' + who + ' was let go (' + why + ')'); } return 'dropped'; };
    const h = app && app.service && app.service.batch ? await held(q, me, app.id) : null;
    if (!h) return drop('gone');
    const got = await app.service.batch.poll(h.key, run.id);
    if (got.pending) return Date.now() - run.since > 26 * 3600000 ? drop('late') : '';
    if (got.error) return drop('failed');
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator, p.version FROM mench.intents p WHERE p.id = $1`, [run.intent]);
    if (!p || N(p.creator) !== me.id) return drop('failed');                            // the intent is gone: nothing to answer
    p.body = await openBody(p, me);
    const m = await marks(), keep = p.body === null ? null : await keepOf(p.id, m);
    if (keep === null) return drop('failed');
    if (!(await take())) return '';                                                    // another server took it up a moment ago
    const share = (await batchOf()).get(app.id) || 1;
    await answer(site, me, p, app, { key: h.key, model: run.model, conn: h.conn }, { m, keep, via: { batch: share, got: { text: got.text, used: got.used, short: got.short }, since: run.since, mark: run.mark || '', past: run.shut && N(p.version) > run.link, code: await namesBox(p.id).catch(() => false) } });      // an intent that asked for the sandbox: its batched answer says it ran no code
    return 'answered';
  }
  // which of these intents are answers an AI wrote for this member (apps/7723776.js, apps/7694844.js)
  async function answeredFor(me, ids) { return new Set(ids.length ? (await q(`SELECT DISTINCT k.intent_in FROM mench.links k WHERE k.intent_in = ANY($1::bigint[]) AND k.entity_in = $2 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($3)`, [ids, me.id, ASKS])).map(r => N(r.intent_in)) : []); }
  return { notebooks: agents, lately, tagDraft, previewDraft, agents, quietOfAnswers, defaultOf: me => features.defaultOf(me), readAs, chainUp,
    // a member's guardrails, for what an app outside Mench is given (apps/7694841.js): what is never told, and what is masked
    guardFor: async me => { const g = await guardOf(me, []); return { never: g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null, mask: t => g.mask.out(String(t || '')) }; },
    depthOf: async me => (await harnessOf(me)).depth,        // how far what an intent of theirs references is followed (@ContextDepth; context.js)
    // what a question in this intent brings of the entities it references, as an answer to it would be told, for everybody of `them` to read (apps/7723776.js)
    toldOf: async (me, id, text, them) => { const over = await talkOver(me, { id }, them), tree = await treeOf(me, { id }, them); return context.of({ me, p: { id }, text, them, also: [...over.ids, ...tree.ids], over: over.ids, depth: (await harnessOf(me, id)).depth }); },
    connectionsFor: me => connectionsLine({ me, outside: true }),      // the connections line as an app outside Mench is given it (apps/7694841.js)
    answeredFor,
    resolveModel: async (me, typed) => features.resolve(me, typed ? await features.choiceId(me, typed) : 0), modelChoices: me => features.choices(me),      // who answers for a member: the app or version they name, else their Default AI (apps/7694817.js)
    stops: async me => { const all = await apps(); return Promise.all((await stoppedFor(me)).map(async x => ({ ...x, name: x.model ? await titleOf(all.find(a => a.id === x.app), x.model) : '' }))); },      // what has stopped answering a member, by name (misses.js)
    whoHears, standingAt, workOf, job, writingOf, settleHalf, checkAnswer, checksOf, askOnceMore, hiddenCounts, contextKinds, setFeature: (...a) => features.set(...a), writingFeatures: me => features.writing(me), underWay: () => underWay.size, cutShort, cutRuns, askAgain, turnsNow, setLimit, limitsOf, GENERIC, modelsAmong, icons, iconOf, plainId, twinAmong, routeFollows, offeredBy, modelEntity, settle, listOf, readDraft, draftThings, AI_APPS, commandsId, askedBy, writersOf, GRANT, apps, versions, listedOn, retired, mediaOf, spent, budget, rankingOf, rankingFor, batchRuns, batchLook, agentRuns: async () => (agentsOut ? agentsOut.waiting() : []), agentLook: (site, me, run) => agentsOut.lookAt(site, me, run), traces, standing, split, share, shares, flowOf, pickBest, picksAll, harnessOf, guard, mine, translate, translationsOf, aside, smallest: (me, chars, ask) => autoPick(me, 'light', { chars, ask }), keeps: async (me, p) => (await standsNow(p, me, await marks())).keep, feature, featureBy, state, stateOf, connect, models, setModel, disconnect, wake, planOf, converse, discover, newOnes, nameOf, arrange, SERVICES };
};
module.exports.call = call;
module.exports.SAYS = SAYS;
module.exports.SERVICES = SERVICES; module.exports.askWhole = askWhole;      // for the tests of how each service is asked (ai.test.js, ai.room.test.js)
module.exports.drawModel = drawModel;
module.exports.why = why;
module.exports.connsOf = connsOf;
module.exports.CUT = CUT; module.exports.cutKind = cutKind; module.exports.cutGroups = cutGroups; module.exports.stillComing = stillComing;      // an answer a restart cut off, and those still on their way (ai.again.test.js)
