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
     saidOf('model', 'asks')                       only these of them: each is looked up by itself, row by row
     MODEL                                         the model alone
     read(row)                                     of such a row: { model, asks, why, took: { input, output, cost } or null, masked, limited } */
const mench = require('../interactions'), born = require('../born'), { WHY } = require('./5705434'), { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, BESIDE = { model: 'ModelAsked', asks: 'ModelsThatWait', input: 'FailedInputTokens', output: 'FailedOutputTokens', cost: 'FailedAnswerCost', masked: 'A2AMasked', limited: 'ToldWhatIsLimited' };
const has = (/** @type {any} */ v) => v !== undefined && v !== null && v !== '' && v !== false;

/** @param {Mench.Query} q @returns {Promise<Record<string, number>>} */
const given = async q => { const at = await born.idsOf(q, Object.values(BESIDE)); return Object.fromEntries(Object.entries(BESIDE).map(([k, h]) => ['said_' + k, N(at[h.toLowerCase()]) || 0])); };
const col = (/** @type {string} */ k) => `CASE WHEN l.intent_out IS NULL THEN (SELECT coalesce(b.value, '') FROM mench.active_links b WHERE b.entity_in = :said_${k} AND b.num = l.id AND b.entity_type = ${INCLUDE} AND b.entity_out = l.entity_out LIMIT 1)
    ELSE (SELECT coalesce(b.value, '') FROM mench.active_links b WHERE b.intent_out = l.intent_out AND b.entity_type = ${LISTED} AND b.entity_out = :said_${k} AND b.num = l.id LIMIT 1) END`;
const saidOf = (/** @type {string[]} */ ...keys) => keys.map(k => col(k) + ' AS ' + k).join(', '), SAID = saidOf(...Object.keys(BESIDE)), MODEL = col('model');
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

/** @param {any} r */
const read = r => ({ model: r.model || '', asks: N(r.asks) || 0, why: WHY.of(r.value), took: r.input === undefined || r.input === null ? null : { input: N(r.input) || 0, output: N(r.output) || 0, cost: has(r.cost) ? N(r.cost) : null }, masked: r.masked || '', limited: r.limited !== undefined && r.limited !== null });

module.exports = { BESIDE, given, SAID, saidOf, MODEL, note, drop, read, modelSays, tookSays, whySays };
