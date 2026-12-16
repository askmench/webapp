// App 3895802 on mench.com: All Models (@AllModels), as it was named on 15 December 2026. Until then this file was models.js.
'use strict';
/* All Models (@AllModels), the index (Shervin, 9 December 2026, 11:09 pm): "collect different metadata about the models,
   including their price for input and output tokens and their release date; a free period or a promotion in a section
   of its own; a leaderboard of all the models that are supported, ranked by total score; their latency and cost per task
   from Artificial Analysis, with its Intelligence Index, and their Arena score. Publicly available and indexable."

   Every version of every AI app on the ledger is a row. What is known of it is kept on the ledger as links to the
   version's user, the way its prices already are (@InputPrice, @OutputPrice), each from a user that names the measure:
     @ReleasedOn          the day it came out: from Artificial Analysis, else the day its maker's list says it was made
     @IntelligenceIndex   Artificial Analysis's Intelligence Index (0 to 100)
     @CostPerTask         what one Intelligence Index task cost to run, in US dollars (Artificial Analysis)
     @FirstTokenSeconds   seconds to the first token, the mean Artificial Analysis measured (its latency)
     @OutputSpeed         output tokens a second, the mean Artificial Analysis measured
     @ArenaScore          its score on Arena's text leaderboard, with style control (arena.ai)
     @ModelPromo          a free period or a promotion, in words: written by hand on the ledger, or "Free" where a
                          source lists both its prices at nothing
   A price is written only where the version has none yet (from Artificial Analysis's list price); one set by hand stays.
   Read once a day by the loop that adds new models (server.js, as Shervin), and once at the start when nothing was
   ever read. Artificial Analysis is asked with the key of the member the loop runs as, kept as a private value on their link to
   @ArtificialAnalysis; Arena's leaderboard is a public dataset (Hugging Face, lmarena-ai/leaderboard-dataset).
   Both are credited on the page, as Artificial Analysis asks of its free API.

   Total score: each of the Intelligence Index and the Arena score taken as a share of the best on the list (the Arena
   score from 1000 up), then the mean of the two; a version with one of them has that one. */
const born = require('../born');
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const N = x => Number(x) || 0;
const INCLUDE = 4230, VOID = 44395, FOLLOW = 3453406;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const FACTS = ['ReleasedOn', 'IntelligenceIndex', 'CostPerTask', 'TimePerTask', 'FirstTokenSeconds', 'OutputSpeed', 'ArenaScore', 'ModelPromo'];
const AA = process.env.MODELS_AA_URL || 'https://artificialanalysis.ai/api/v2/language/models/free',      // (each read from a stand-in on the local test site only)
  // the endpoint of a paid (Pro) key, which adds time per task: asked first, and the free one when the key is not Pro
  AA_PRO = process.env.MODELS_AA_PRO_URL || (process.env.MODELS_AA_URL ? '' : 'https://artificialanalysis.ai/api/v2/language/models'),
  ARENA = process.env.MODELS_ARENA_URL || 'https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config=text_style_control&split=latest';
// Release days looked up by hand (Shervin, 13 December 2026: "For the models that you do not have a release date for, search
// online and find their release date, so we have one for every single model"). Neither source gave these a day. Each is
// written to the ledger once, as @ReleasedOn's link to the version, only while the version has none: a day a source or a
// person gives later stays. By model id; the day is the maker's own (general availability, or the first public preview
// where the id is a preview's).
const RELEASED = {
  'gemini-4-neon': '2026-11-18', 'gemini-4-hydrogen': '2026-11-12', 'gemini-4-carbon': '2026-11-10', 'gemini-4-argon': '2026-10-13',      // Gemini API changelog
  'gemini-3.8-flash': '2026-09-02', 'gemini-3.7-flash': '2026-08-13', 'gemini-3.6-flash': '2026-07-21', 'gemini-3.5-flash-lite': '2026-07-21',      // Gemini API changelog
  'gemini-3.5-flash': '2026-05-19', 'gemini-3.1-flash-lite': '2026-05-07', 'gemini-3.1-pro-preview': '2026-02-19',      // Google Cloud model pages; Google's announcement of the preview
  'muse-spark-1.3': '2026-09-02', 'muse-spark-1.2': '2026-08-05', 'muse-spark-1.1': '2026-07-09',      // Meta's announcements
  'muse-wonder-1.0': '2026-10-12', 'muse-ember-1.0': '2026-11-09', 'muse-ember-1.1': '2026-12-08', 'meta/muse-ember-1.1:free': '2026-12-08',
  'gpt-3.5-turbo': '2023-03-01' };                             // the day OpenAI opened it in its API
const releasedOf = model => RELEASED[String(model || '').toLowerCase()] || '';
// Prices looked up by hand (Shervin, 13 December 2026, 11:57 pm: "all the models need to have a pricing set, and hopefully
// none of them are dashes"): the maker's list price per 1M tokens in US dollars, input and output, standard tier, for a
// prompt in the shortest context tier. Written once, as @InputPrice's and @OutputPrice's links to the version, only while it
// has none: a price set by hand or read from a source later stays. Looked up on 14 December 2026.
const PRICES = {
  'gemini-4-neon': [3, 15], 'gemini-3.5-flash': [1.5, 9], 'gemini-3.7-flash': [0.75, 3.75],      // Google's Gemini API pricing; Google Cloud's (3.7 Flash: introductory, see PROMOS)
  'gpt-6.3-astra': [8, 40], 'gpt-6.3-astra-healthcare': [8, 40],      // OpenAI's API pricing page
  'gpt-6-sol': [2, 10], 'gpt-5.6-sol': [5, 30], 'gpt-5.6-luna': [0.2, 1.2], 'gpt-5.5': [5, 30], 'gpt-5.4': [2.5, 15], 'gpt-5': [1.25, 10], 'gpt-4o': [2.5, 10], 'gpt-3.5-turbo': [0.5, 1.5],      // OpenAI's page for each model
  'gpt-6.1-terra-healthcare': [1, 5], 'gpt-6-luna-healthcare': [0.1, 0.5],      // OpenAI's healthcare rates of 11 December 2026, the same as GPT-6.1 Terra and GPT-6 Luna (as reported; not on OpenAI's pricing page yet)
  'grok-4.6': [2, 6], 'grok-4.5': [2, 6],      // xAI's pricing, a prompt under 200,000 tokens
  'muse-ember-1.0': [0.1, 0.5], 'muse-ember-1.1': [0.07, 0.35] };      // Meta's Model API (1.0 up to 200,000 tokens; 1.1 after its free week)
// Free periods and promotions looked up by hand: each written once as @ModelPromo's link to the version, while it has none.
// A free period says "Free until YYYY-MM-DD": the index then shows the version at $0 with an asterisk until that day.
const INTRO = 'Introductory price through 2026-12-31; $1.50 / $7.50 per 1M tokens from 2027-01-01';
const PROMOS = {
  'muse-ember-1.1': 'Free until 2026-12-15 (11:59 pm Pacific) on Meta\'s Model API; then $0.07 / $0.35 per 1M tokens',
  'gemini-3.8-flash': INTRO, 'gemini-3.7-flash': INTRO, 'gemini-3.6-flash': INTRO };
// Prices that were written wrong, put right once (Shervin, 16 December 2026, 12:10 pm, greenlighting "Correct two GPT prices"):
// what was written, and the maker's list price that replaces it. OpenAI's pricing page, read on 16 December 2026: GPT-6.1 Terra
// $1 / $5 and GPT-6 Luna $0.10 / $0.50 at the Standard tier; $0.50 / $2.50 and $0.05 / $0.25 are its Batch and Flex rates.
// A price is replaced only while it is still the one written wrong: one set by hand since stays.
const CORRECTED = { 'gpt-6.1-terra': { was: [0.5, 2.5], now: [1, 5] }, 'gpt-6-luna': { was: [0.05, 0.25], now: [0.1, 0.5] } };
const priceOf = model => PRICES[String(model || '').toLowerCase()] || null, promoOf = model => PROMOS[String(model || '').toLowerCase()] || '';
// A free period, read from a promotion's words: { until } while it lasts ("Free until 2026-12-15": the day itself counted, in
// Vancouver), { until: null } for one with no end ("Free: ..."), null when the words say no free period or it is over
function freeOf(promo, today) {
  const t = String(promo || '').trim();
  if (!/^free\b/i.test(t)) return null;
  const until = (/(\d{4}-\d{2}-\d{2})/.exec(t) || [])[1] || null;
  return until && until < today ? null : { until };
}
const VARIANT = new Set(['max', 'xhigh', 'high', 'medium', 'low', 'minimal', 'thinking', 'reasoning', 'nonreasoning', 'non', 'adaptive', 'preview', 'latest', 'instruct', 'chat', 'experimental', 'exp', 'beta', 'style', 'control']);
// what a model is called, reduced so the same model is met under each source's spelling: "GPT-6.2 Astra (max)", "gpt-6-2-astra" and "gpt-6.2-astra" are one
const keyOf = s => String(s || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[-_](\d{4}-?\d{2}-?\d{2}|\d{8})\b/g, ' ').split(/[^a-z0-9]+/).filter(w => w && !VARIANT.has(w)).join('');
const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '')); return Number.isFinite(n) ? n : null; };
const short = (v, d = 2) => v === null || v === undefined ? '' : String(Math.round(v * 10 ** d) / 10 ** d);

module.exports = ({ q, pool, ai, log = () => {}, Say, Refuse }) => {
  async function get(url, headers = {}, ms = 20000) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
    try { const r = await fetch(url, { headers: { accept: 'application/json', ...headers }, signal: stop.signal }); return { status: r.status, data: r.ok ? await r.json().catch(() => null) : null }; }
    catch (e) { return { status: 0, data: null }; } finally { clearTimeout(t); }
  }
  const ids = async () => born.idsOf(q, ['AllModels', 'ArtificialAnalysis', 'ArenaAI', 'InputPrice', 'OutputPrice', ...FACTS]);

  /* ---------- the Artificial Analysis key ---------- */
  async function keyLink(run, me, at) {
    const rows = await run(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND ${LIVE('mench.links')} ORDER BY id DESC`, [FOLLOW, at.artificialanalysis, me.id]);
    return rows.filter(r => { try { const j = JSON.parse(r.value); return !!(j && j.k); } catch (e) { return false; } });
  }
  async function keyFor(me) {
    const at = await ids(); if (!at.artificialanalysis) return null;
    const [row] = await keyLink(q, me, at); if (!row) return null;
    return String(JSON.parse(row.value).k);
  }
  // Connect: tried with Artificial Analysis first, and kept only when it answers; a private value on their
  // link to @ArtificialAnalysis. An administrator's, for the index the whole site reads. { ok } or a refusal in words
  async function connect(site, me, body) {
    if (!me || !me.admin) throw new Refuse(Sx('SayOnlyAnAdministratorConnectsTheSourcesOfTheIn5cnx', "Only an administrator connects the sources of the index"));
    const at = await ids(); if (!at.artificialanalysis) throw new Say(Sx('SayArtificialAnalysisIsNotOnThisLedgerYet2qlv', "Artificial Analysis is not on this ledger yet"));
    const key = String(body.key || '').trim();
    if (body.remove === true) {
      if (body.confirmed !== true) throw new Say(Sx('SayRemovingTheKeyIsConfirmedInASecondStep', "Removing the key is confirmed in a second step"));
      return write(async run => { let n = 0; for (const r of await keyLink(run, me, at)) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, r.id]); n++; } return { ok: true, removed: n }; });
    }
    if (!/^[\w.:-]{16,200}$/.test(key)) throw new Say(Sx('SayThatDoesNotLookLikeAnArtificialAnalysisKey2nur', "That does not look like an Artificial Analysis key"));
    const r = await get(AA + '?page=1', { 'x-api-key': key });
    if (r.status === 401 || r.status === 403) throw new Say(Sx('SayArtificialAnalysisDidNotAcceptThatKeyCheckTh11qo', "Artificial Analysis did not accept that key. Check that it is copied whole and still active"));
    if (r.status !== 200 || !r.data) throw new Say(Sx('SayArtificialAnalysisCouldNotBeReachedTryAgainI5azj', "Artificial Analysis could not be reached. Try again in a moment"));
    const value = JSON.stringify({ k: key });
    await write(async run => {
      for (const old of await keyLink(run, me, at)) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, old.id]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, FOLLOW, at.artificialanalysis, me.id, value]);
    });
    log('[models] member ' + me.id + ' connected Artificial Analysis');
    return { ok: true };
  }
  async function write(work) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  /* ---------- reading the sources ---------- */
  async function readAA(key) {
    const out = [];
    // a Pro key reads the full list, which has time per task; a free key is turned away there and reads the free one
    const pro = AA_PRO ? await get(AA_PRO + '?page=1', { 'x-api-key': key }) : null, from = pro && pro.status === 200 && pro.data && Array.isArray(pro.data.data) ? AA_PRO : AA;
    for (let page = 1; page <= 20; page++) {
      const r = from === AA_PRO && page === 1 ? pro : await get(from + '?page=' + page, { 'x-api-key': key });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return out.length ? out : { error: r.status === 401 || r.status === 403 ? Sx('SayTheKeyWasNotAccepted80ts', "the key was not accepted") : r.status === 429 ? Sx('SayOverItsLimitForNow1lzu', "over its limit for now") : Sx('SayNoAnswer9qfn', "no answer ({})", r.status) };
      for (const m of r.data.data) {
        if (!m || !m.slug) continue;
        const ev = m.evaluations || {}, pr = m.pricing || {}, pf = m.performance_v3 || {}, old = m.performance || {}, cost = m.artificial_analysis_intelligence_index_cost || {};
        out.push({ perTaskTime: num(pf.time_per_task_seconds), slug: String(m.slug), name: String(m.name || m.slug), maker: m.model_creator && m.model_creator.name ? String(m.model_creator.name) : '', released: /^\d{4}-\d{2}-\d{2}/.test(String(m.release_date || '')) ? String(m.release_date).slice(0, 10) : '',
          index: num(ev.artificial_analysis_intelligence_index), perTask: num(cost.cost_per_task && typeof cost.cost_per_task === 'object' ? cost.cost_per_task.total_cost : cost.cost_per_task),
          input: num(pr.price_1m_input_tokens), output: num(pr.price_1m_output_tokens), latency: num(pf.mean_time_to_first_token_seconds ?? old.median_time_to_first_token_seconds), speed: num(pf.mean_output_tokens_per_second ?? old.median_output_tokens_per_second) });
      }
      if (!(r.data.pagination && r.data.pagination.has_more)) break;
    }
    return out;
  }
  async function readArena() {
    const out = [];
    for (let at = 0; at < 2000; at += 100) {
      const r = await get(ARENA + '&offset=' + at + '&length=100');
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.rows)) return out.length ? out : { error: Sx('SayNoAnswer9qfn', "no answer ({})", r.status) };
      for (const x of r.data.rows) { const row = x && x.row; if (row && row.model_name && (!row.category || row.category === 'overall')) out.push({ name: String(row.model_name), score: num(row.rating), rank: num(row.rank), on: String(row.leaderboard_publish_date || '').slice(0, 10), maker: String(row.organization || '') }); }
      if (r.data.rows.length < 100 || (r.data.num_rows_total && at + 100 >= r.data.num_rows_total)) break;
    }
    return out;
  }
  // the best of a source's rows for each model (a model measured at several efforts is taken at its best)
  const byKey = (rows, score) => { const m = new Map(); for (const r of rows) { const k = keyOf(r.slug || r.name); if (!k) continue; const had = m.get(k); if (!had || (score(r) ?? -1) > (score(had) ?? -1)) m.set(k, r); } return m; };
  // a version's row of a source: by its model id, then by its name
  const meet = (m, v) => m.get(keyOf(v.model)) || m.get(keyOf(v.name)) || null;

  // Every chat version of every AI app, with what the ledger holds on it now
  async function rows() {
    const at = await ids(), out = [];
    for (const app of await ai.apps()) {
      if (!app.service) continue;
      for (const [i, v] of (await ai.versions(app)).entries()) if (!out.some(x => x.id === v.id)) out.push({ app: { handle: app.handle, name: app.name, who: app.service.who || '' }, place: i + 1, ...v });
    }
    // who offers each (Shervin, 13 December, 1:13 pm): its maker's own app, and every service that follows it (@OpenRouter; ai.js, routeFollows)
    const routes = ai.offeredBy ? await ai.offeredBy(out.map(v => v.id)).catch(() => new Map()) : new Map();
    for (const v of out) v.offered = [{ handle: v.app.handle, who: v.app.who || v.app.name }, ...(routes.get(v.id) || []).filter(r => r.handle !== v.app.handle).map(r => ({ handle: r.handle, who: r.who, ids: r.ids }))];
    const users = out.map(v => v.id), measures = ['InputPrice', 'OutputPrice', ...FACTS].map(h => [h, at[h.toLowerCase()]]).filter(x => x[1]);
    const facts = new Map();
    if (users.length && measures.length) for (const l of await q(`SELECT l.id, l.user_in, l.user_out, l.value FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.user_out = ANY($2::bigint[]) AND l.type = $3 AND ${LIVE('l')} ORDER BY l.id`, [measures.map(x => x[1]), users, INCLUDE])) {
      const h = (measures.find(x => x[1] === N(l.user_in)) || [])[0]; if (!h) continue;
      const f = facts.get(N(l.user_out)) || {}; f[h] = { id: N(l.id), value: String(l.value ?? '') }; facts.set(N(l.user_out), f);
    }
    for (const v of out) v.facts = facts.get(v.id) || {};
    return { at, versions: out };
  }

  // Read the sources and write what changed, as this member. { aa: { read, met } | { error }, arena: ..., wrote }
  async function collect(site, me, { catalogs = null } = {}) {
    const { at, versions } = await rows();
    if (!at.allmodels || !FACTS.every(h => at[h.toLowerCase()])) return { error: Sx('SayTheIndexIsNotOnThisLedgerYet9sfm', "the index is not on this ledger yet") };
    const key = await keyFor(me), aa = key ? await readAA(key) : { error: Sx('SayNotConnected3fnt', "not connected") }, arena = await readArena();
    const aaRows = Array.isArray(aa) ? byKey(aa, r => r.index) : new Map(), arenaRows = Array.isArray(arena) ? byKey(arena, r => r.score) : new Map();
    const want = [], said = { aa: Array.isArray(aa) ? { read: aa.length, met: 0 } : aa, arena: Array.isArray(arena) ? { read: arena.length, met: 0 } : arena };
    for (const v of versions) {
      const a = meet(aaRows, v), r = meet(arenaRows, v), made = catalogs && catalogs.get(String(v.model).toLowerCase());
      if (a) said.aa.met++; if (r) said.arena.met++;
      const set = (h, value) => { if (value === '' || value === null || value === undefined) return; const had = v.facts[h]; if (!had || had.value !== String(value)) want.push({ v: v.id, h, value: String(value), old: had ? had.id : null }); };
      if (a) { set('ReleasedOn', a.released); set('IntelligenceIndex', short(a.index, 1)); set('CostPerTask', short(a.perTask, 4)); set('TimePerTask', short(a.perTaskTime, 1)); set('FirstTokenSeconds', short(a.latency, 2)); set('OutputSpeed', short(a.speed, 1)); }
      if (!v.facts.ReleasedOn && !(a && a.released) && made) set('ReleasedOn', made);
      else if (!v.facts.ReleasedOn && !(a && a.released) && releasedOf(v.model)) set('ReleasedOn', releasedOf(v.model));      // looked up by hand, where no source says
      if (r) set('ArenaScore', short(r.score, 0));
      if (a && a.input !== null && !v.facts.InputPrice) set('InputPrice', short(a.input, 4));
      if (a && a.output !== null && !v.facts.OutputPrice) set('OutputPrice', short(a.output, 4));
      if (a && a.input === 0 && a.output === 0 && !v.facts.ModelPromo) set('ModelPromo', 'Free: Artificial Analysis lists both its prices at nothing');
    }
    if (want.length) await write(async run => {
      for (const w of want) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6, p_voids => $7)`, [site.id, me.id, INCLUDE, at[w.h.toLowerCase()], w.v, w.value, w.old]);
    });
    log('[models] the index read as member ' + me.id + ': Artificial Analysis ' + (said.aa.error ? '(' + said.aa.error + ')' : said.aa.read + ' rows, ' + said.aa.met + ' versions met') + '; Arena ' + (said.arena.error ? '(' + said.arena.error + ')' : said.arena.read + ' rows, ' + said.arena.met + ' versions met') + '; ' + want.length + ' facts written');
    return { ...said, wrote: want.length };
  }

  // The release days looked up by hand, written for every version that still has none: at the start, as the member given
  // (Shervin). Asks no outside source. Returns how many were written.
  async function seedReleased(site, me) {
    const { at, versions } = await rows();
    if (!at.releasedon) return 0;
    const want = versions.filter(v => !v.facts.ReleasedOn && releasedOf(v.model));
    if (want.length) await write(async run => { for (const v of want) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, INCLUDE, at.releasedon, v.id, releasedOf(v.model)]); });
    if (want.length) log('[models] ' + want.length + ' release days written, looked up by hand: ' + want.map(v => '@' + v.handle + ' ' + releasedOf(v.model)).join(', '));
    return want.length;
  }
  // The prices and promotions looked up by hand (PRICES, PROMOS), written for every version that still has none: at the start,
  // as the member given (Shervin). Asks no outside source. Returns how many links were written.
  async function seedPrices(site, me) {
    const { at, versions } = await rows(), want = [];
    for (const v of versions) {
      const p = priceOf(v.model), promo = promoOf(v.model);
      if (p && at.inputprice && !v.facts.InputPrice) want.push([at.inputprice, v, String(p[0])]);
      if (p && at.outputprice && !v.facts.OutputPrice) want.push([at.outputprice, v, String(p[1])]);
      if (promo && at.modelpromo && !v.facts.ModelPromo) want.push([at.modelpromo, v, promo]);
    }
    if (!want.length) return 0;
    await write(async run => { for (const [to, v, value] of want) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, INCLUDE, to, v.id, value]); });
    log('[models] prices and promotions looked up by hand, written: ' + want.map(([to, v, value]) => '@' + v.handle + ' ' + (to === at.modelpromo ? '(a promotion)' : (to === at.inputprice ? 'in ' : 'out ') + value)).join(', '));
    return want.length;
  }
  // CORRECTED, at a start, as the member given (Shervin): each wrong price link voided and the right one written. Returns how many
  async function correctPrices(site, me) {
    const { at, versions } = await rows(), fix = [];
    for (const v of versions) {
      const c = CORRECTED[String(v.model || '').toLowerCase()]; if (!c) continue;
      for (const [k, i, to] of [['InputPrice', 0, at.inputprice], ['OutputPrice', 1, at.outputprice]]) {
        const f = v.facts[k]; if (!to || !f || num(f.value) !== c.was[i]) continue;
        fix.push({ v, k, to, old: f.id, value: String(c.now[i]) });
      }
    }
    if (!fix.length) return 0;
    await write(async run => { for (const x of fix) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, x.old]); await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, INCLUDE, x.to, x.v.id, x.value]); } });
    log('[models] prices put right, as member ' + me.id + ': ' + fix.map(x => '@' + x.v.handle + ' ' + (x.k === 'InputPrice' ? 'in ' : 'out ') + x.value).join(', '));
    return fix.length;
  }
  // the day each of these versions came out, as the ledger has it: version id → 'YYYY-MM-DD'
  async function released(ids) {
    const at = await born.idsOf(q, ['ReleasedOn']), out = new Map();
    if (!at.releasedon || !ids.length) return out;
    for (const l of await q(`SELECT l.user_out, l.value FROM mench.links l WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.type = $3 AND ${LIVE('l')} ORDER BY l.id`, [at.releasedon, ids, INCLUDE]))
      if (/^\d{4}-\d{2}-\d{2}/.test(String(l.value || ''))) out.set(N(l.user_out), String(l.value).slice(0, 10));
    return out;
  }

  /* ---------- the index ---------- */
  async function index(me) {
    const { at, versions } = await rows();
    const f = (v, h) => v.facts[h] ? v.facts[h].value : '', n = (v, h) => num(f(v, h)), today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Vancouver' });
    const best = { index: Math.max(0, ...versions.map(v => n(v, 'IntelligenceIndex') || 0)), arena: Math.max(0, ...versions.map(v => n(v, 'ArenaScore') || 0)) };
    // (Shervin, 13 December: the Intelligence Index, Best Answer, cost per task, latency and output speed are no longer listed,
    // "as none of those columns are generated for any of the models". An index a source gives still counts in the total score.)
    const list = versions.map(v => {
      const index = n(v, 'IntelligenceIndex'), arena = n(v, 'ArenaScore'), parts = [];
      if (index !== null && best.index) parts.push(index / best.index * 100);
      if (arena !== null && best.arena > 1000) parts.push(Math.max(0, arena - 1000) / (best.arena - 1000) * 100);
      return { h: v.handle, name: v.name, model: v.model, app: v.app, offered: v.offered.length > 1 ? v.offered : undefined, first: v.place === 1 || undefined, released: f(v, 'ReleasedOn'), arena,
        input: n(v, 'InputPrice'), output: n(v, 'OutputPrice'), promo: f(v, 'ModelPromo'), free: freeOf(f(v, 'ModelPromo'), today) || undefined,
        // Artificial Analysis's three (Shervin, 14 December 2026, 12:07 am): its Intelligence Index, the time one of its tasks took, and what it cost
        iq: n(v, 'IntelligenceIndex'), tpt: n(v, 'TimePerTask'), cpt: n(v, 'CostPerTask'), score: parts.length ? Math.round(parts.reduce((s, x) => s + x, 0) / parts.length * 10) / 10 : null };
    }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || String(b.released).localeCompare(String(a.released)) || a.name.localeCompare(b.name));
    list.forEach((x, i) => { x.rank = x.score === null ? null : i + 1; });
    const when = async h => { const id = at[h.toLowerCase()]; if (!id) return null; const [r] = await q(`SELECT max(c.time) AS t FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.user_in = $1 AND l.type = $2`, [id, INCLUDE]); return r && r.t ? new Date(r.t).toISOString() : null; };
    const aaOn = me && me.admin ? !!(await keyFor(me)) : undefined;
    return { ok: true, models: list, sources: { aa: { at: await when('IntelligenceIndex'), connected: aaOn }, arena: { at: await when('ArenaScore') } }, admin: !!(me && me.admin) || undefined };
  }

  return { connect, collect, index, seedReleased, seedPrices, correctPrices, released, keyOf, FACTS, freeOf, CORRECTED };
};
