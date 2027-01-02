// How each AI maker is asked, and what comes back: a model's answer, a picture, a video, the list of what a key can use. What Mench is, in full: https://mench.com/about
'use strict';
/* One service for each maker (SERVICES), and one for any address that speaks as OpenAI does (compatible, ownAddress): where it is asked, how a question is put to it,
   what its answer, its count of tokens and its refusals look like. Nothing here reads Mench, and nobody's key is kept here: whoever asks hands it over.

     askWhole(service, key, model, system, parts, opts)    an answer, gone on with where it was cut off    { text, used, … } or { error, kind }. One that looked things up has its words as its maker sent them too (`raw`):
                                                           in `text` the pages it cites are marks (apps/7722709.js)
     service.models(key)                                   what a key can use
     drawModel, service.draw, service.film                 pictures and videos */
const stream = require('./3467924.stream'), outbound = require('../outbound'), webpages = require('./7722709'), standard = require('./7880038');
const Sx = require('../say');
const theirs = require('../theirwords'), { means } = theirs, retirement = require('./3895802.retired'), ID = require('../ids'), N = Number;
const skill = require('../skills').reads({
  GoOnFromYourLastWords: { needs: 'words' }
});

const MEDIA = require('../numbers')({ pictures: 'PicturesInAnAnswer', videos: 'VideosInAnAnswer', refs: 'ReferencesInAnAnswer' });
const MB = 1024 * 1024;
const SECONDS = require('../numbers')({ least: 'SecondsOfTheShortestVideo', most: 'SecondsOfTheLongestVideo', usual: 'SecondsOfAUsualVideo' });          // the length of a video an AI asks for, in seconds
const base = (env, or) => String(process.env[env] || or).replace(/\/+$/, '');       // the address of each service; a test points these at a stand-in
/* What a model is for, by its name: the skill #TellWhatAModelIsForByItsName, a line for each list a maker's models stand on (theirwords.js). A new model lands on
   the list its name is a phrase of, and one that is named in a new way is added to the line there: no name of a model is typed here. */
const NAMED = theirs.of('TellWhatAModelIsForByItsName', {
  means: { speaks: 'a model speaks or listens', mute: 'a model writes no answer', early: 'a model is an early one', shortcut: 'a name is a shortcut', plain: 'a word of a name is no size' },
  which: { list: 'a model goes on', none: 'a model goes on no list of', changes: 'a video is changed by', begins: 'a connection begins with' } });
const LISTS = { versions: 'chat', imagemodels: 'image', videomodels: 'video' };      // what a list of models is for, by the end of the handle it was born with
// a model that plainly does not write: it speaks or listens, or does something else than answering (New Models takes it off a list of versions)
const mute = (maker, id) => NAMED.means('speaks', id) || NAMED.means('mute', id) || (!!maker && NAMED.is('none', maker, id));
// what a model of this maker does: 'chat' (it answers), 'image', 'video', or '' where its name says neither. A service of any maker's models: whether it writes
const does = (maker, id) => { if (!maker) return mute('', id) ? '' : 'chat';
  const l = NAMED.which('list', id), kind = l ? LISTS[(/(versions|imagemodels|videomodels)$/.exec(l.born) || [])[1]] || '' : '';
  return kind === 'chat' ? (mute(maker, id) ? '' : kind) : NAMED.means('speaks', id) ? '' : kind; };
const isSmall = id => means('small', NAMED.without('plain', id));      // (Nano Banana is a name, not a size)
// several models by their names alone, the best first: a small one after the others, then the higher number, then as they came (the newest first, where a maker says when)
const numberIn = id => N(((/\d+(?:[.-]\d{1,2}(?!\d))?/.exec(String(id)) || ['0'])[0]).replace('-', '.')) || 0;
const best = ids => ids.map((id, at) => ({ id, at, small: isSmall(id) ? 1 : 0, n: numberIn(id) })).sort((a, b) => a.small - b.small || b.n - a.n || a.at - b.at).map(x => x.id);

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
const ALLOWS = require('../numbers')({ lately: 'AnswersACostIsReckonedBy', goesOn: 'TimesACutAnswerGoesOn', enough: 'CharactersOfACutAnswerWorthKeeping', many: 'ModelsAskedWithoutAYes', room: 'TokensAnAnswerMayTake', small: 'TokensOfASmallModel', wait: ['MinutesAnAnswerMayTake', 60000], again: ['MinutesToAskAgainAfterARestart', 60000], picture: ['LargestPictureToAnAIModelInMB', MB], question: ['LargestQuestionToAnAIModelInMB', MB],
  lost: ['DaysAMissingAnswerIsSaid', 86400000], readers: 'AnswersPreparedAtOnce', writers: 'AnswersWrittenAtOnce', parts: 'PartsAnsweredOneByOne' });
// One long question to a service (apps/3467924.stream.js): its answer read as it is written, and what it took known even where it was cut off.
// A service that will not send a stream is asked for its answer whole
const unstreamed = new Set();
async function askLong(url, { headers, body, ms, shape, plain = body, hears }) {
  const at = url.split('?')[0] + ' ' + String(body.model || '');
  if (!unstreamed.has(at)) { const r = await stream.long(url, { headers, body, ms: ms || ALLOWS.wait, shape, hears }); if (r.status !== 400 || !means('whole', errText(r.data))) return r; if (unstreamed.size > 500) unstreamed.clear(); unstreamed.add(at); }
  return call(url.replace(':streamGenerateContent?alt=sse', ':generateContent'), { method: 'POST', ms: ms || ALLOWS.wait, headers, body: plain });
}
// whether a service refused a question for the room it asked for: more than this model can write
const roomy = r => r.status === 400 && means('room', errText(r.data));
// Whether a key's list of models offers one: by its name, or as a dated or numbered release of it ("claude-opus-5-5-20261001",
// "gemini-4-carbon-001", "-latest"), which the service takes by the plain name too. A longer name is another model:
// "claude-opus-5" is not offered by "claude-opus-5-5".
const has = (offered, model) => offered.some(id => id === model || (id.startsWith(model + '-') && (r => /^(\d{8}|\d{4}-\d{2}-\d{2}|\d{3})$/.test(r) || (!r.includes('-') && GENERIC(r)))(id.slice(model.length + 1))));
// A name that is a shortcut, not a model: "gemini-pro-latest", "chatgpt-4o-latest", "gemini-flash-latest" point at whatever
// model their maker puts behind them that day. Mench routes by its own lists, so such a name is never a version of an app
// here: not read as one, not written as one, not answered as.
const GENERIC = model => NAMED.means('shortcut', model);
// Which models an intent asks of an app: the one it answers with today, every one of its versions, or one by its own id
const LATEST = '\u0000latest', EACH = '\u0000each';
// How far an answer may go on the web: searches and pages read in one request, the words one page may take, and how often a
// long one may be taken up again. Each search costs the member's key (@WebSearchPrice).
const WEB = require('../numbers')({ searches: 'WebSearchesInAnAnswer', reads: 'WebPagesReadInAnAnswer', pageTokens: 'TokensOfAWebPage', turns: 'TimesASearchGoesOn' });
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
// its own, written on Mench by the version that answered. { bytes } or { error }.
const drawMemo = new Map(), ring = key => require('crypto').createHash('sha256').update(String(key)).digest('hex').slice(0, 24);
// The model is the first on the app's list on Mench (@GrokImageModels, @GeminiAIVideoModels...) that the key can
// use; when the key offers none of those, the best of its own list that does it (`kind`); when even that finds none, the first on
// Mench's list, for the service to accept or refuse. A key's list that did not arrive says nothing about the key:
// Mench's first model is tried then too, and the service says itself what is wrong if something is. That choice
// is not remembered, so the list is asked for again the next time.
async function drawModel(who, maker, kind, key, list, listed = []) {
  const k = who + ':' + kind + ':' + ring(key) + ':' + listed.join(','), had = drawMemo.get(k);
  if (had && Date.now() - had.at < 600000) return had.model;
  const ids = await list(), model = ids ? (listed.find(m => has(ids, m)) || best(ids.filter(id => does(maker, id) === kind))[0] || listed[0] || '') : listed[0] || '';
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
// Whether a reply was cut short: 'line', the connection broke while it was written; 'late', it was waited for as long as its member waits; 'room', it had used up what it may write (each maker's own word for that: theirwords.js)
const shortOf = (r, why) => r && r.cut ? r.late ? 'late' : 'line' : why && means('used', why, true) ? 'room' : '';
/* A question asked to the end. Where the reply was cut short, the same model is shown its own words so far and goes on from the last of them, some times at the most
   (@TimesACutAnswerGoesOn), with no tool of its own; all of it is paid for, and counted. What is not whole then is handed on as far as it goes (apps/7880038.js reads it so),
   unless hardly anything had come. `on`: how often it went on; `short`: why it is not whole even so. */
async function askWhole(service, key, model, system, parts, opts = {}) {
  const seen = r => r && r.text && !r.short && !opts.words && standard.unfinished(r.text) ? { ...r, short: 'room' } : r;
  let got = seen(await service.ask(key, model, system, parts, opts));
  for (let on = 0; got && !got.error && got.short && got.short !== 'late' && on < ALLOWS.goesOn; on++) {
    const had = got.text, next = await service.ask(key, model, system, [...parts, { text: skill('GoOnFromYourLastWords', { words: webpages.placed(had) }) }], { ...opts, web: '', opens: '', code: false, cache: false, words: true, ...(opts.hears ? { hears: t => opts.hears(standard.joined(had, t)) } : {}) });
    got = { ...got, used: next && next.used ? plusUsed(got.used, next.used) : got.used, ...(next && next.text ? { text: standard.joined(had, next.text), ...(got.raw ? { raw: standard.joined(got.raw, next.text) } : {}), short: next.short || '', on: on + 1 } : {}) };
    if (!next || !next.text) break;
    got = seen(got);
  }
  return got && (got.short === 'line' || got.short === 'late') && String(got.text || '').length < ALLOWS.enough ? { ...fault(0, service.who, null), used: got.used } : got;
}
const clip = s => Math.min(SECONDS.most, Math.max(SECONDS.least, Math.round(N(s) || SECONDS.usual)));

/* Looking things up. A maker's own search, run by it while its model answers, on the member's key: what a model is told of it goes with it
   (`opts.web`), so that one that is asked without it is not told that it can. `opts.searches` and `opts.reads`: how often it may, where that is another number than an answer's. Every answer says which pages it cites (apps/7722709.js): `pages`,
   marked in its words, and `opened`, those it was shown (`read`: those it opened).
   OpenAI, xAI and Meta give it to a model asked through their Responses, and nothing of the question is kept there (`store`). Null where the
   service or the model gives none: it is asked without, and one that refused twice in a row is asked so at once for some hours (`unlooked`) */
const unlooked = new Map(), looksAt = at => { const no = unlooked.get(at); return !no || no.times < 2 || Date.now() - no.at > 6 * 3600000; };
const looked = (at, did) => { if (did) return unlooked.delete(at); if (unlooked.size > 500) unlooked.clear(); unlooked.set(at, { times: ((unlooked.get(at) || {}).times || 0) + 1, at: Date.now() }); };
async function lookUp(who, root, key, model, system, parts, opts, include = '') {      // include: what this maker has to be asked for by name to say which pages its model was shown
  const content = parts.map(p => p.text !== undefined ? { type: 'input_text', text: p.text } : { type: 'input_image', image_url: p.b64 ? b64url(p) : p.url });
  const body = { model, input: [{ role: 'system', content: system + '\n\n' + opts.web }, { role: 'user', content }], tools: [{ type: 'web_search' }], max_tool_calls: (opts.searches || WEB.searches) + (opts.reads || WEB.reads), max_output_tokens: opts.most || ALLOWS.room, store: false, ...(include ? { include: [include] } : {}), ...(opts.effort ? { reasoning: { effort: opts.effort } } : {}) };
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
  return text.trim() ? { text, raw: is.map(c => c.text).join(''), used: took, ...(short ? { short } : {}), ...(calls.length ? { web: true, pages, opened } : {}) }
    : { ...fault(r.status === 200 ? 500 : r.status, who, r.data, r.status === 200 ? (r.data.incomplete_details || {}).reason || r.data.status || '' : undefined), ...(took ? { used: took } : {}) };
}
// maker: the app whose lines tell its models apart (by its id, or the handle it was born with), or '' for a service of any maker's models. tokens: what it calls the room of an answer.
// draws, films: whether it is asked for pictures and videos here, bytes: that it hands a picture over as bytes only where asked to.
// looks: how it looks things up: 'responses', as above, or the name of a tool of the same chat (OpenRouter's). shows: `include`, above
// turns: whether what each round of an answer's actions found is a message of its own (a part with `turn`). OpenAI keeps a question for half an hour and reads the next one from there, but only up to where a message ended: in one
// message that grows, nothing of it is ever read again. Any other maker reads what stands the same from the beginning, however it is parted
/* A maker that keeps what it was asked for the next question that begins the same way (`keeps`: OpenAI, from GPT-5.6 on) charges a quarter more for all it keeps. What a question asked once would leave there is never read again, so
   nothing of it is to be kept: prompt_cache_options says so. `kept`: the models that do not take that choice, as each said itself */
const kept = new Set();
const openaiLike = (who, env, url, maker, tokens, { via: call = call0, exact = false, batches = false, draws = false, films = false, bytes: inBytes = false, edits = '', looks = '', shows = '', turns = false, keeps = false, hears = false } = {}) => ({
  who, video: false, url: true, draws, films, hears, web: !!looks,
  mute: id => mute(maker, id),               // whether a model of this service plainly answers no intent
  // the model a key makes pictures or video with: Mench's list first (see drawModel)
  async pickMedia(key, kind, listed) {
    if (!(kind === 'sound' ? hears : kind === 'video' ? films : draws)) return '';
    const list = async () => { const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } }); return r.status === 200 && r.data && Array.isArray(r.data.data) ? r.data.data.sort((a, b) => N(b.created || 0) - N(a.created || 0)).map(m => String(m.id)) : null; };
    return drawModel(who, maker, kind, key, list, listed);
  },
  /* one picture: { bytes, model, used } (used: the tokens, from a model priced by the token) or { error }. `of`: one there is, to
     change: { kind, bytes, type, change }. Each maker takes it in its own way (`edits`: OpenAI a list of addresses, xAI one
     address, Meta the file; read in their guides). One that is not taken (a model that changes none, a kind of file it does not
     read) costs nothing, and a new one is made from the whole description, as before */
  async draw(key, prompt, model, of = null) {
    if (!draws) return { error: Sx('SayDoesNotMakePicturesHere033w', "{} does not make pictures here", who) };
    if (!model) return { error: Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no {model} that makes pictures", who) };
    const auth = { authorization: 'Bearer ' + key }, asIs = inBytes ? { response_format: 'b64_json' } : {}, ask = (to, body) => call(base(env, url) + to, { method: 'POST', ms: 240000, headers: auth, body });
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
  /* a piece of a recording in words: { text } or { error }. `piece`: { bytes, type }; `names`: whom and what they may name, as it is written, which is all it is told beside the sound */
  async hear(key, model, piece, names = '') {
    if (!hears) return { error: Sx('SayDoesNotPutSoundIntoWordsHere4dfh', "{} does not put sound into words here", who) };
    if (!model) return { error: Sx('SayYourKeyOffersNoModelThatPutsSoundIntoWords97xx', "Your {} key offers no {model} that puts sound into words", who) };
    for (let turn = 0; ; turn++) {
      let r; try { const form = new FormData(); form.append('model', model); if (names) form.append('prompt', String(names).slice(0, 900)); form.append('file', new Blob([piece.bytes], { type: piece.type }), 'piece.m4a');
        const got = await fetch(base(env, url) + '/audio/transcriptions', { method: 'POST', headers: { authorization: 'Bearer ' + key }, body: form, signal: AbortSignal.timeout(300000) }); r = { status: got.status, data: await got.json().catch(() => null) }; } catch (e) { r = { status: 0, data: null }; }
      if (r.status === 200 && r.data && typeof r.data.text === 'string') return { text: r.data.text.trim() };
      if (turn < 2 && (r.status === 0 || r.status === 429 || r.status >= 500)) { await new Promise(done => setTimeout(done, 2000 * (turn + 1))); continue; }      // one of many pieces: asked again, twice
      return fault(r.status === 200 ? 500 : r.status, who, r.data);
    }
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
    if (of && of.kind === 'video' && /mp4/.test(of.type) && NAMED.said('changes', maker)) {
      const by = NAMED.said('changes', maker), video = { url: dataUrl(of) };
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
    const ids = r.data.data.sort((a, b) => N(b.created || 0) - N(a.created || 0)).map(m => String(m.id)).filter(id => does(maker, id) === 'chat');
    return { models: ids, first: (maker ? best(ids) : ids)[0] || '' };
  },
  // every model the key can use, for New Models (apps/3895802.find.js, discover): each with when it came out (seconds) and what the service calls it
  async catalog(key) {
    const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } });
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return fault(r.status || 500, who, r && r.data);
    const all = r.data.data.filter(m => m && m.id).map(m => ({ id: String(m.id), created: N(m.created) || 0, name: '', last: retirement.dayOf(m.shutdown_date) })), of = kind => all.filter(m => does(maker, m.id) === kind);
    return { chat: of('chat'), image: draws ? of('image') : [], video: films ? of('video') : [], days: r.data.data.some(m => m && 'shutdown_date' in m) };      // days: it says of each the day it ends (OpenAI), so none ends unsaid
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
  async ask(key, model, system, parts, opts = {}) {      // opts: what its member chose (harness.asking): most, the room for the answer in tokens; effort; ms, how long it is waited for. words: plain words come back, and no JSON. web: it may look things up, and what it is told of that. once: nothing goes on from it
    const root = base(env, url), at = root + ' ' + model, may = !!(opts.web && looks && looksAt(at)); if (may && looks === 'responses') { const r = await lookUp(who, root, key, model, system, parts, opts, shows); if (r) { if (!r.error) looked(at, true); return r; } }
    const from = turns ? parts.findIndex(p => p.turn) : -1, asked = (from < 0 ? [parts] : [parts.slice(0, from), ...parts.slice(from).map(p => [p])]).map(said => ({ role: 'user', content: said.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: p.b64 ? b64url(p) : p.url } }) }));
    const asIs = [{ role: 'system', content: system }, ...asked], tool = may && looks !== 'responses', body = { model, messages: tool ? [{ role: 'system', content: system + '\n\n' + opts.web }, ...asked] : asIs, ...(tool ? { tools: [{ type: looks }] } : {}), [tokens]: opts.most || ALLOWS.room, ...(opts.words ? {} : { response_format: { type: 'json_object' } }), ...(opts.effort ? { reasoning_effort: opts.effort } : {}), ...(keeps && opts.once && !tool && !kept.has(at) ? { prompt_cache_options: { mode: 'explicit' } } : {}) };      // room for a model that thinks before it writes: its thinking is counted against the same number. (prompt_cache_options: see `kept`)
    const send = () => call !== call0 ? call(base(env, url) + '/chat/completions', { method: 'POST', ms: opts.ms || ALLOWS.wait, headers: { authorization: 'Bearer ' + key }, body }) : askLong(base(env, url) + '/chat/completions', {      // (an address somebody typed is asked through its own guard, outbound.js)
      headers: { authorization: 'Bearer ' + key }, ms: opts.ms, shape: 'openai', hears: opts.hears, plain: body, body: { ...body, stream: true, stream_options: { include_usage: true } } });
    let r = await send();
    if (roomy(r) && body[tokens] > ALLOWS.small) { body[tokens] = ALLOWS.small; r = await send(); }      // a model that cannot write that much: asked with less room
    if (r.status === 400 && body.prompt_cache_options) { delete body.prompt_cache_options; if (kept.size > 500) kept.clear(); kept.add(at); r = await send(); }      // a model that takes no such choice: asked again without it, and so from then on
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
    if (whole && body.tools && (searches || found.length)) return { ...webpages.marked(text, found, searches > 0), raw: text, used: took, ...(short ? { short } : {}), web: true, opened: found.filter(f => f.seen) };
    return whole ? { text, used: took, ...(short ? { short } : {}) } : { ...fault(r.status === 200 ? 500 : r.status, who, r && r.data, r.status === 200 ? (((r.data || {}).choices || [])[0] || {}).finish_reason || '' : undefined), ...(took ? { used: took } : {}) };
  }
});

// Each AI app the code can speak to, by its id on Mench. An app listed under @AIApps that is not here can be
// followed but not connected yet. `url`: whether it fetches a photo by its address; `video`: whether it watches one. What else a maker
// takes, and where a key of it is made, stand on its entity (@AIAppProfile; apps/3467924.js, makers). Where it is asked stays here: whoever changed that
// address would be handed the keys of members
const SERVICES = {
  [ID.CLAUDE]: {                                                 // @Claude
    who: Sx.late(() => Sx('SayAnthropic', "{Anthropic}")), video: false, url: true,
    mute: id => mute(ID.CLAUDE, id),
    async models(key) {
      const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return fault(r.status || 500, 'Anthropic', r && r.data);
      const ids = r.data.data.map(m => String(m.id));
      return { models: ids, first: best(ids)[0] || '' };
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
      const tools = () => [...(web ? [{ type: 'web_search_20250305', name: 'web_search', max_uses: opts.searches || WEB.searches }, { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: opts.reads || WEB.reads, max_content_tokens: WEB.pageTokens, citations: { enabled: true } }] : []),
        ...(opts.code ? [{ type: 'code_execution_20250825', name: 'code_execution' }] : [])];
      // Where the same question is sent again within minutes (an answer that acts through a connection, round after
      // round), the rules, the question and what was found last are marked for Anthropic's cache: written once at a little more than the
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
      return text.trim() ? { text, used: got, ...(short ? { short } : {}), ...(looked ? { web: true, pages, opened: seen, raw: is.map(c => String(c.text || '')).join('') } : {}) } : { ...fault(r && r.status === 200 ? 500 : r ? r.status : 0, 'Anthropic', r && r.data, r && r.status === 200 ? (r.data && r.data.stop_reason) || '' : undefined), ...(got ? { used: got } : {}) };
    }
  },
  [ID.CHATGPT]: { ...openaiLike(Sx.late(() => Sx('SayOpenAI9wo9', "{OpenAI}")), 'AI_BASE_CHATGPT', 'https://api.openai.com/v1', ID.CHATGPT, 'max_completion_tokens', { draws: true, batches: true, edits: 'list', looks: 'responses', turns: true, keeps: true, hears: true, shows: 'web_search_call.action.sources' }) },      // @ChatGPT
  [ID.GROK]: { ...openaiLike(Sx.late(() => Sx('SayXAI3c03', "{xAI}")), 'AI_BASE_GROK', 'https://api.x.ai/v1', ID.GROK, 'max_tokens', { draws: true, films: true, bytes: true, edits: 'one', looks: 'responses' }) },      // @Grok
  // @Muse: Meta's Muse models, through the Meta Model API, which speaks OpenAI's Chat Completions. Pictures by Muse Image.
  muse: { ...openaiLike(Sx.late(() => Sx('SayMeta', "{Meta}")), 'AI_BASE_MUSE', 'https://api.meta.ai/v1', 'muse', 'max_completion_tokens', { draws: true, edits: 'file', looks: 'responses' }) },
  // @OpenRouter: the models of every maker through one key, by OpenRouter, which speaks OpenAI's Chat Completions. Its
  // list of models is the same for every key and names each model's prices, so a key is tried where OpenRouter says
  // whose it is (GET /key), and what an answer cost is what OpenRouter says it charged for it (usage.cost). `open`:
  // Mench does not mirror its list. A member chooses the model their connection answers with, and a model becomes a
  // version on Mench, with its prices, the first time it answers.
  openrouter: (() => {
    const root = () => base('AI_BASE_OPENROUTER', 'https://openrouter.ai/api/v1'), auth = key => ({ authorization: 'Bearer ' + key });
    const svc = openaiLike(Sx.late(() => Sx('SayOpenRouter8gl4', "{OpenRouter}")), 'AI_BASE_OPENROUTER', 'https://openrouter.ai/api/v1', '', 'max_tokens', { exact: true, looks: 'openrouter:web_search' });
    const writes = m => { const out = (m.architecture && m.architecture.output_modalities) || ['text']; return Array.isArray(out) && out.includes('text') && !out.includes('image') && !out.includes('audio') && !NAMED.means('speaks', m.id) && /^[\w.:/-]{1,120}$/.test(String(m.id)); };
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
    return { ...svc, catalog: undefined, open: true,
      async models(key) {
        const who = await call(root() + '/key', { headers: auth(key) });
        if (who.status !== 200) return fault(who.status || 500, 'OpenRouter', who && who.data);
        const rows = await list(key); if (rows.error) return rows;
        const ids = rows.map(m => String(m.id)), begins = NAMED.said('begins', 'openrouter');
        return { models: ids, first: ids.includes(begins) ? begins : ids[0] || '' };
      },
      // what OpenRouter lists for one model: its name, and its prices in US dollars a million tokens
      async listing(key, model) {
        const rows = await list(key), m = rows.error ? null : rows.find(x => String(x.id) === model), p = (m && m.pricing) || {};
        return m ? { name: String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 80), input: perMillion(p.prompt), output: perMillion(p.completion), cached: perMillion(p.input_cache_read), wrote: perMillion(p.input_cache_write) } : null;
      } };
  })(),
  [ID.GEMINI]: {                                                 // @GeminiAI: the one that watches video
    who: Sx.late(() => Sx('SayGoogle', "{Google}")), video: true, url: false,
    mute: id => mute(ID.GEMINI, id),
    async models(key) {
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.models)) return fault(r.status === 400 ? 401 : r.status || 500, 'Google', r && r.data);
      const ids = r.data.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, '')).filter(id => does(ID.GEMINI, id) === 'chat');
      return { models: ids, first: best(ids)[0] || '' };
    },
    async catalog(key) {      // Google says nothing of when a model came out: New Models goes by the number in its name
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.models)) return fault(r.status === 400 ? 401 : r.status || 500, 'Google', r && r.data);
      const all = r.data.models.filter(m => m && m.name && (m.supportedGenerationMethods || []).includes('generateContent')).map(m => ({ id: String(m.name).replace(/^models\//, ''), created: 0, name: String(m.displayName || '') })), of = kind => all.filter(m => does(ID.GEMINI, m.id) === kind);
      return { chat: of('chat'), image: of('image'), video: of('video') };
    },
    async gone(key, id) { return (await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models/' + encodeURIComponent(id), { headers: { 'x-goog-api-key': key } })).status === 404; },
    draws: true, films: true,
    async pickMedia(key, kind, listed) {
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta');
      const list = async () => { const r = await call(root + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } }); return r.status === 200 && r.data && Array.isArray(r.data.models) ? r.data.models.map(m => String(m.name).replace(/^models\//, '')) : null; };
      return drawModel('Google', ID.GEMINI, kind, key, list, listed);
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

// The answer an AI was asked for, read from what it wrote (apps/7880038.js)
const planOf = (raw, kinds) => standard.planOf(raw, kinds, { pictures: MEDIA.pictures, videos: MEDIA.videos, seconds: clip });
const clock = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

// A Follow link that keeps keys. Its value is {"c": [the member's connections to the app, in order]}, each
// {"i": its id, "k": the key, "m": the model, "n": the name its member gave it, "t": when it was made}. The oldest are written as {"k": the key, "m": the model}, one connection, which reads as the first.
const connsOf = v => { let j = null; try { j = JSON.parse(v); } catch (e) { return []; }
  if (!j) return [];
  if (Array.isArray(j.c)) return j.c.filter(c => c && c.k).map((c, n) => ({ i: String(c.i || n + 1), k: String(c.k), m: String(c.m || ''), n: String(c.n || ''), t: Number(c.t) || 0 }));
  return j.k ? [{ i: '1', k: String(j.k), m: String(j.m || ''), n: '', t: 0 }] : []; };
/* ---------- an AI app Mench gives an address ----------
   Any service that speaks OpenAI's Chat Completions is an AI app once Mench says where it is: an entity under @AIApps
   whose link under @AIEndpoint holds its address (a field of the profile every AI app takes, typed by an administrator in
   that app's editor). Nothing here names such a service: adding one is adding an entity. Where the app is placed under
   @AIEndpointOwn instead, each member gives the address of a service of their own when they connect, and it is kept with
   their key, as one private value. Either way the address is asked through outbound.js, which asks no address inside this
   site's own network. Like @OpenRouter these are `open`: Mench does not mirror their list of models.
   In a test, AI_BASE_ENDPOINTS names a stand-in for an address: "https://the.address/v1=http://127.0.0.1:4011/compat/v1". */
const standIns = () => String(process.env.AI_BASE_ENDPOINTS || '').split(',').map(x => x.trim().split('=')).filter(x => x.length === 2 && x[0] && x[1]).map(([a, b]) => [a.replace(/\/+$/, ''), b.replace(/\/+$/, '')]);
const toEndpoint = (url, opts) => { for (const [from, to] of standIns()) if (url === from || url.startsWith(from + '/') || url.startsWith(from + '?')) return call(to + url.slice(from.length), opts); return outbound.call(url, opts); };
const compat = new Map(), owns = new Map();
function compatible(who, address) {
  const k = who + ' ' + address, had = compat.get(k); if (had) return had;
  const svc = { ...openaiLike(who, '', address, '', 'max_tokens', { via: toEndpoint }), catalog: undefined, open: true, address };
  if (compat.size > 500) compat.clear();
  compat.set(k, svc);
  return svc;
}
// a member's own service: what is kept as the key is its address, a space, and its key
function ownAddress(who) {
  const had = owns.get(who); if (had) return had;
  const to = k => { const t = String(k), i = t.indexOf(' '), address = i > 0 ? outbound.endpoint(t.slice(0, i)) : null; return address ? { svc: compatible(who, address), key: t.slice(i + 1) } : null; };
  const none = () => ({ error: Sx('SayThisConnectionHoldsNoAddressToAskRemoveItAnd2jme', "This {connection} holds no address to ask. Remove it, and connect again with the address of your service") });
  const svc = { ...openaiLike(who, '', 'https://address.invalid', '', 'max_tokens'), catalog: undefined, open: true, own: true,
    models: async k => { const t = to(k); return t ? t.svc.models(t.key) : none(); },
    ask: async (k, ...rest) => { const t = to(k); return t ? t.svc.ask(t.key, ...rest) : none(); },
    pickMedia: async () => '', draw: async () => none(), film: async () => none(),
    hostOf: k => { const t = String(k), i = t.indexOf(' '); try { return i > 0 ? new URL(t.slice(0, i)).host : ''; } catch (e) { return ''; } } };
  if (owns.size > 200) owns.clear();
  owns.set(who, svc);
  return svc;
}
module.exports = { MEDIA, MB, SECONDS, call, ALLOWS, NAMED, does, has, GENERIC, isSmall, LATEST, EACH, plusUsed, why, drawModel, wait, askWhole, SERVICES, planOf, clock, connsOf,
  compatible, ownAddress };
