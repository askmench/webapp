// App 3904406 on mench.com: Loops (@Loops). What the work of a loop asks an AI model. What Mench is, in full: https://mench.com/about
'use strict';
/* Some loops do a work that takes many questions: what belongs together (apps/3904406.ties.js), which of two holds (apps/3904406.holds.js), what photos show (apps/3904406.shows.js). Each asks as whoever wrote the loop, on their key and of the model the loop names, several questions at once, and is
   answered a line each. A run is over once its work is done, its time is up, it took as many dollars as Mench says, or the model could not be asked or read three times. What it took stands in an intent by that model under the loop, for its writer alone. */
const mench = require('../interactions'), { ANSWERS } = require('../readers'), pub = require('../publish'), RT = require('./3900252.ratings'), W = require('./3904406.tiewords');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const HOW = require('../numbers')({ once: 'QuestionsOnLinksAtOnce', run: ['MinutesOfARunOfLinks', 60000] }), N = Number;

/* ai: asks an AI model (apps/3467924.js, converse) */
module.exports = ({ q, pool, ai, stopping = () => false, now = Date.now, log = () => {} }) => {
  /** A run that begins @param {any} site @param {any} me @param {{ intent: number }} loop @param {any} model who is asked: { app, model } @param {number} dollars the most it takes */
  const begin = (site, me, loop, model, dollars) => ({ site, me, model, dollars, loop: loop.intent, until: now() + HOW.run, cost: 0, asked: 0, missed: 0, took: [], why: '', by: null });
  const over = c => !!c.why || stopping() || now() > c.until || c.cost >= c.dollars;
  /** Each of a list, so many at a time, until the run is over */
  const each = async (c, list, work) => { const left = [...list]; await Promise.all(Array.from({ length: HOW.once }, async () => { while (left.length && !over(c)) await work(left.shift()); })); };
  /** One question: Map(the number of a line → what it says), or null where no line came. Three of those end the run. `shows`: photos and videos to look at, each with its number, [{ no, file }]. One that could not be shown says nothing in the answer */
  async function ask(c, system, text, shows = []) {
    if (!c.model) { c.why = Sx('SayConnectAnAIModelWithYourOwnKeyFirstSomeLinks15qe', "connect {an AI model} with your own key first: some links are found with it"); return null; }
    const r = await ai.converse(c.site, c.me, { app: c.model.app.handle, model: c.model.model || '', work: c.loop, words: true, system, text, ...(shows.length ? { shows } : {}) }), unseen = new Map((r.unseen || []).map(no => [no, ''])); if (!r.error && shows.length && unseen.size === shows.length) return unseen;
    if (r.error) { if (r.rest || r.gone || r.guard || ++c.missed >= 3) c.why = r.error; return null; }
    c.by = r.by; c.cost += N(r.cost) || 0; c.took.push(r.lines || []); c.asked++; const got = W.pairs(r.text); if (!got.size && ++c.missed >= 3) c.why = Sx('SayTheAIModelsAnswersCouldNotBeReadThreeTimesOv9x9j', "The {AI model}'s answers could not be read three times over"); return got.size ? new Map([...got, ...unseen]) : null;
  }
  /** What the run took, as an intent of the model that was asked @param {number} work the entity that says what the loop does @param {string} said what came of it */
  async function note(c, loop, work, said) {
    if (!c.by || !c.took.length) return; const [its] = await mench.entities(q, { id: work }, 'handle, name'), [who] = await mench.entities(q, { id: c.me.id }, 'handle'), types = await pub.types(q), reply = types.byId.get(ANSWERS[0]); if (!its || !who || !reply) return;
    const text = [its.name || its.handle, said, '', '@' + its.handle, ...RT.addLines(c.took), (reply.prefix || '') + reply.sign + loop.hashtag, ';@' + who.handle].join('\n');
    try { if (pub.isLimited(await pub.parse(q, text))) await pub.publish(pool, q, { site: c.site, me: { id: c.by.id, admin: false }, text, trusted: true }); } catch (e) { log('[loops] what a run took was not written: ' + String(e && e.message).slice(0, 160)); }
  }
  return { begin, over, each, ask, note };
};
