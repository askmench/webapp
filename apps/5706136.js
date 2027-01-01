// @ts-check
// Entity 5706136 on mench.com: Failed Answer (@FailedAnswer). What Mench keeps of an answer that did not come, and of one that is still at its maker's batch service.  What Mench is, in full: https://mench.com/about
'use strict';
/* An AI model that was asked and did not answer stands on @FailedAnswer: for the member, at the intent that asked, or said of the member where no intent did. Its number is the app, its value what stopped it (WHY,
   5705434.js). An answer its maker gives later stands on @BatchRun the same way until it comes, its value the maker's name for the batch. One link says one thing: what else there is to say of either is a link of its own,
   for the same member at the same intent, on the list of that fact, its number the link it is said of:

     model     @ModelAsked            which model, by the name its maker gives it
     asks      @ModelsThatWait        how many an intent asks that waits for its writer's yes
     input     @FailedInputTokens     what came to nothing had read, in tokens, where a service that had begun counts them,
     output    @FailedOutputTokens    had written,
     cost      @FailedAnswerCost      and cost, in US dollars, where Mench has a price for the model
     masked    @A2AMasked             with which masks it was sent (5706500.js)
     limited   @ToldWhatIsLimited     that it was told an intent not everyone may read

   All of them stand under @PrivateValues.

     await note(run, site, by, { list, who, intent, app, value, says: { model, … } })      written, with all that is said of it; gives its link
     await drop(run, site, by, [links])            taken back, with all that is said of them
     SAID, await given(q)                          what is said of one, as columns of a question beside `l`, and the numbers they name: a whole question is mench.links(q, { …, given: { …, ...await given(q) } }, 'l.value, ' + SAID)
     MODEL                                         the model alone
     read(row)                                     of such a row: { model, asks, why, took: { input, output, cost } or null, masked, limited } */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), { WHY } = require('./5705434'), { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, BESIDE = { model: 'ModelAsked', asks: 'ModelsThatWait', input: 'FailedInputTokens', output: 'FailedOutputTokens', cost: 'FailedAnswerCost', masked: 'A2AMasked', limited: 'ToldWhatIsLimited' };
const LISTS = ['FailedAnswer', 'BatchRun'], has = (/** @type {any} */ v) => v !== undefined && v !== null && v !== '' && v !== false;

/** @param {Mench.Query} q @returns {Promise<Record<string, number>>} */
const given = async q => { const at = await born.idsOf(q, Object.values(BESIDE)); return Object.fromEntries(Object.entries(BESIDE).map(([k, h]) => ['said_' + k, N(at[h.toLowerCase()]) || 0])); };
const col = (/** @type {string} */ k) => `CASE WHEN l.intent_out IS NULL THEN (SELECT coalesce(b.value, '') FROM mench.active_links b WHERE b.entity_in = :said_${k} AND b.num = l.id AND b.entity_type = ${INCLUDE} AND b.entity_out = l.entity_out LIMIT 1)
    ELSE (SELECT coalesce(b.value, '') FROM mench.active_links b WHERE b.intent_out = l.intent_out AND b.entity_type = ${LISTED} AND b.entity_out = :said_${k} AND b.num = l.id LIMIT 1) END`;
const SAID = Object.keys(BESIDE).map(k => col(k) + ' AS ' + k).join(', '), MODEL = col('model');
/** for somebody, on a list: at an intent, or said of them @param {any} who @param {any} intent */
const ends = (who, intent) => (/** @type {number} */ list) => (intent ? { type: LISTED, entity_in: N(who), entity_out: list, intent_out: N(intent) } : { type: INCLUDE, entity_in: list, entity_out: N(who) });
/** @param {Mench.Query} run @param {any} who @param {any} intent @param {number} link @param {Record<string, any>} says */
const beside = async (run, who, intent, link, says) => { const at = await given(run), to = ends(who, intent); return Object.keys(BESIDE).filter(k => at['said_' + k] && has(says[k])).map(k => ({ ...to(at['said_' + k]), num: link, ...(says[k] === true ? {} : { value: String(says[k]) }) })); };

/** @param {Mench.Query} run @param {any} site @param {any} by @param {{ list: number, who: any, intent?: any, app: any, value: string, says?: Record<string, any> }} one @returns {Promise<number>} */
async function note(run, site, by, { list, who, intent = 0, app, value, says = {} }) {
  const { type, ...c } = ends(who, intent)(list), link = await mench.write(run, site, by, type, { ...c, num: N(app), value });
  await mench.writeAll(run, site, by, await beside(run, who, intent, link, says)); return link;
}
/** @param {Mench.Query} run @param {any} site @param {any} by @param {any[]} links */
async function drop(run, site, by, links) {
  const ids = links.map(N), of = Object.values(await given(run)).filter(Boolean); if (!ids.length) return 0;
  const its = of.length ? await mench.links(run, { num: ids, if: `(l.entity_type = ${LISTED} AND l.entity_out = ANY(:of::bigint[]) OR l.entity_type = ${INCLUDE} AND l.entity_in = ANY(:of::bigint[]))`, given: { of } }, 'l.id') : [];
  return mench.takeBack(run, site, by, [...ids, ...its.map(l => N(l.id))]);
}
/** What a service had counted of an answer that came to nothing, as it is said @param {{ input?: any, output?: any, cost?: any } | null} [took] */
const tookSays = took => (took ? { input: Math.round(N(took.input) || 0), output: Math.round(N(took.output) || 0), cost: took.cost === null || took.cost === undefined ? null : Math.round(took.cost * 1e6) / 1e6 } : {});
/** a model as it is said: without a space @param {any} m */
const modelSays = m => String(m || '').replace(/\s+/g, '').slice(0, 120);
/** what stopped it, as its link says it @param {string} kind */
const whySays = kind => WHY.say(WHY.keys().includes(kind) ? kind : 'error');

// (what was written before each of these was a link of its own: "@123 a-model 900 20 0.001", "-" for what nobody knew. `settle` says it so)
const OLD = /^(@\S+) (\S+)(?: (\d+) (\d+) ([\d.]+|-))?$/, had = (/** @type {any} */ v) => (v === '-' ? '' : v);
/** @param {any} value @returns {Record<string, any> | null} */
const older = value => { const m = OLD.exec(String(value || '')); if (!m) return null; const waits = WHY.of(m[1]) === 'waits'; return { value: m[1], [waits ? 'asks' : 'model']: had(m[2]), ...(m[3] === undefined ? {} : { input: m[3], output: m[4], cost: had(m[5]) }) }; };
/** @param {any} r */
const read = r => { const x = older(r.value) || r; return { model: x.model || '', asks: N(x.asks) || 0, why: WHY.of(x.value), took: x.input === undefined || x.input === null ? null : { input: N(x.input) || 0, output: N(x.output) || 0, cost: has(x.cost) ? N(x.cost) : null }, masked: x.masked || '', limited: x.limited !== undefined && x.limited !== null }; };

/** What one link said several of is said one by one, in the name of whoever said it, through the same app and at the very moment it was said (firstId, ../listed.js, goes by that). At each start of the server, for what the one
    before it wrote; gives how many those were
    @param {{ q: Mench.Query, pool: any }} at @returns {Promise<number>} */
async function settle({ q, pool }) {
  const at = await born.idsOf(q, LISTS), of = LISTS.map(h => N(at[h.toLowerCase()]) || 0), now = await given(q); if (!Object.values(now).every(Boolean)) return 0;
  const where = { 'l.value': { like: '% %' }, 'l.intent_in': mench.NONE, with: { c: 'id' }, if: `(l.entity_type = ${LISTED} AND l.entity_out = ANY(:of::bigint[]) AND l.intent_out IS NOT NULL OR l.entity_type = ${INCLUDE} AND l.entity_in = ANY(:of::bigint[]) AND l.entity_out IS NOT NULL AND l.intent_out IS NULL)`, given: { of } }; let n = 0;
  for (const { id } of await mench.links(q, where, 'l.id', 'l.id')) n += await together(pool, async run => {
    const [l] = await mench.links(run, { ...where, 'l.id': N(id) }, 'l.id, l.entity_creator AS creator, l.entity_in, l.entity_out, l.intent_out, l.num, l.value, c.entity_domain AS site, c.entity_app AS app, c.time::text AS time'); if (!l) return 0;
    const batch = N(l.entity_out) === of[1], b = /^(.+) ([^\s~]+)(?:~([^~]*))?(~shut)?$/.exec(String(l.value)), says = batch ? b && { value: b[2], model: b[1], masked: b[3] || '', limited: !!b[4] } : older(l.value); if (!says) return 0;
    const who = N(l.intent_out ? l.entity_in : l.entity_out), list = N(l.intent_out ? l.entity_out : l.entity_in), { type, ...c } = ends(who, l.intent_out)(list);
    const say = async (/** @type {any} */ x) => N((await run('SELECT mench.append_via($1, $2, $3, $4, p_entity_in => $5, p_entity_out => $6, p_intent_out => $7, p_num => $8, p_value => $9, p_replaces => $10, p_time => $11) AS id',
      [l.app, l.site, l.creator, x.type, x.entity_in, x.entity_out, x.intent_out || null, x.num, x.value ?? null, x.replaces || null, l.time]))[0].id);
    const link = await say({ type, ...c, num: l.num, value: says.value, replaces: l.id }); for (const x of await beside(run, who, l.intent_out, link, says)) await say(x); return 1;
  });
  return n;
}
module.exports = { BESIDE, given, SAID, MODEL, note, drop, read, older, settle, modelSays, tookSays, whySays };
