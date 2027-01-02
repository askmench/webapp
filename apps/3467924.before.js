// @ts-check
// App 3467924 on mench.com: AI Models (@AIModels). The answer that is there already, before an AI model is asked the same once more. What Mench is, in full: https://mench.com/about
'use strict';
/* Every answer stands on Mench, so a question that was asked before need not be paid for again. As somebody asks an AI model, what was asked before is looked through for the same question, and the answer it got is shown with its day: they take that
   one, or ask anew. No AI model is asked for it, and nothing is written.

     the same      both hold the same words, in any order: each in its one form, words that mean the same as one (apps/7256.meant.js), a name as the words it is made of. Without those that only hold a sentence together, as Mench says them (allOf,
                   apps/7697939.js), and without the names of the AI models that are asked: today is not tomorrow, and a no is another question. One of few words ("And why?") says too little by itself: how many it takes is a number on Mench
                   (@WordsInAQuestionAskedBefore). Whoever asks is shown the question of then, where it was put in other words
     may be read   a question and an answer that whoever asks may read, whoever asked it then
     still holds   no longer ago than @DaysAnAnswerIsOffered, and where something was looked up for it, who arrives today say, than @HoursALookedUpAnswerIsOffered. None that gave way to another or whose time is over, and none that was asked off the
                   record */
const mench = require('../interactions'), naming = /** @type {any} */ (require('./7697939')), { ANSWERS } = /** @type {any} */ (require('../readers')), { ASKS } = /** @type {any} */ (require('./3895805.tally'));
const { own } = /** @type {any} */ (require('./7723776.conversation')), { INCLUDES_ANY, MENTION } = require('../ids'), MOST = require('../numbers')({ words: 'WordsInAQuestionAskedBefore', days: 'DaysAnAnswerIsOffered', hours: 'HoursALookedUpAnswerIsOffered', shown: 'CharactersShownOfAnEarlierAnswer' }), N = Number;
const LONG = 4000, LOOKED = 40, HOUR = 36e5;      // a text longer than this is no question that is asked twice; and how many that hold the same words are looked at
const spaced = (/** @type {string} */ t) => t.replace(/([a-z])([A-Z])/g, '$1 $2');
// a text without the lines that hold one reference and nothing else: who may read it, what it answers, for which of its words an entity stands
const said = (/** @type {any} */ text) => String(text || '').replace(/^[ \t]*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]+(?:[ \t]+(?:[\d.,:%-]+|"[^"\n]*"))?[ \t]*$/gm, '');

/** What a question is compared by. `asked`: the handles of the AI models it is put to, which are no part of it. Pure @param {string} text @param {Set<string>} [asked] @returns {Set<string>} */
function keysIn(text, asked = new Set()) {
  const words = said(text).replace(/[-+!?:;.,|=_~^*]?@([A-Za-z0-9_]+)/g, (all, h) => (asked.has(h.toLowerCase()) ? ' ' : ' ' + h + ' '));
  return naming.allOf(spaced(words));
}
/** Do two questions ask the same? Pure @param {Set<string>} a @param {Set<string>} b */
const same = (a, b) => a.size === b.size && [...a].every(k => b.has(k));

/* q           the database                 pub         what an intent names, in words (publish.js)
   bodies      the words of intents as one member may read them: bodies([{ id, body, creator }], me) → Map(id, as text → words, or null)
   quiet, says what an answer says of itself, which is none of its words (apps/7723776.conversation.js, own)
   models      the AI models somebody may ask: [{ handle }]
   tells       which of these intents all of these may read (readers.js)
   gone, past  which intents gave way to another, and which hold no more: Maps by id
   ids         { off: @OffTheRecord, rounds: @ActionRounds } */
module.exports = (/** @type {any} */ { q, pub, bodies, quiet, says, models, tells, gone, past, ids, now = Date.now }) => {
  const named = async (/** @type {string[]} */ texts) => { const names = await pub.lookup(q, texts, []); return texts.map(t => String(pub.named(t, names)).replace(/[-+!?:;.,|=_~^*]?@([A-Za-z0-9_]+)/g, '@$1')); };
  /** The newest answer to the same question, or null @param {any} me @param {{ text: string, not?: number }} asks not: an intent that is none of it (the one that is being changed) */
  async function of(me, { text, not = 0 }) {
    if (!me || !me.id || me.viaKey || me.viaLoop || String(text || '').length > LONG) return null;
    const ai = await models(), put = new Set(ai.map((/** @type {any} */ m) => String(m.handle).toLowerCase())), want = keysIn(text, put); if (want.size < MOST.words) return null;
    // what it names may stand in the words that are kept as a number, and as a name here: so it is looked for by the words that begin with no capital, and then compared by all of them
    const words = said(text).replace(/[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]+/g, ' '), low = naming.allOf(words.replace(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}'’]*/gu, ' ')), plain = [...(low.size ? low : naming.allOf(words))]; if (!plain.length) return null;
    const at = await ids(), rows = await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS by, a.id AS answer, a.hashtag AS tag, a.body AS said, a.entity_creator AS model, c.time,
        EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = a.id AND k.entity_in = $3 AND k.entity_type = ${MENTION}) AS looked,
        ARRAY(SELECT k.entity_in FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_type = ${INCLUDES_ANY} AND k.entity_in IS NOT NULL AND k.entity_out IS NULL ORDER BY k.num, k.id) AS among
      FROM mench.active_intents p JOIN mench.active_links r ON r.intent_out = p.id AND r.entity_type = ANY($4::bigint[]) AND r.entity_in IS NULL AND r.entity_out IS NULL JOIN mench.active_intents a ON a.id = r.intent_in JOIN mench.interactions c ON c.id = a.id
      WHERE to_tsvector('simple', coalesce(p.body, '')) @@ to_tsquery('simple', $1) AND length(p.body) < ${LONG} AND p.id <> $2 AND c.time > now() - make_interval(days => ${MOST.days})
        AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = a.id AND k.entity_in IS NOT NULL AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($5))
        AND NOT EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = $6)
      ORDER BY a.id DESC LIMIT ${LOOKED}`, [naming.meant.among(plain), N(not), N(at.rounds) || 0, ANSWERS, ASKS(), N(at.off) || 0]);      // (a Mench that holds one of the two no more, or not yet, asks by none)
    if (!rows.length) return null;
    const read = await named(rows.map((/** @type {any} */ r) => said(r.body))), hit = rows.filter((/** @type {any} */ r, /** @type {number} */ i) => same(want, keysIn(read[i], put)) && (!r.looked || now() - new Date(r.time).getTime() < MOST.hours * HOUR)); if (!hit.length) return null;
    const [open, away, over] = await Promise.all([tells({ who: [N(me.id)] }, hit.flatMap((/** @type {any} */ r) => [N(r.id), N(r.answer)])), gone(), past()]), out = (/** @type {number} */ id) => !open.has(id) || away.has(id) || over.has(id);
    for (const r of hit) {
      if (out(N(r.id)) || out(N(r.answer))) continue; const answer = (await bodies([{ id: r.answer, body: r.said, creator: r.model }], me)).get(String(r.answer)); if (answer === null || answer === undefined) continue;
      const [told] = await named([said(own(answer, { quiet: await quiet(), says }))]), is = told.replace(/\n\s*\n/g, '\n').trim(), us = await mench.entities(q, { id: [...new Set([r.by, r.model, ...r.among].map(N))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, cover`), one = (/** @type {any} */ id) => { const u = us.find((/** @type {any} */ x) => N(x.id) === N(id)); return u ? { handle: u.handle, name: u.name, cover: u.cover || '' } : null; }; if (!is) continue;
      const asked = read[rows.indexOf(r)].replace(/\s+/g, ' ').trim();
      const talk = r.among.map(N).includes(N(me.id)) ? r.among.filter((/** @type {any} */ id) => N(id) !== N(me.id)).map(one).filter(Boolean) : null;
      return { id: N(r.answer), tag: r.tag, time: r.time, by: talk && talk.length === 1 ? talk[0] : one(r.model), text: is.slice(0, MOST.shown), more: is.length > MOST.shown || undefined, asked: { tag: r.hashtag, text: asked.slice(0, MOST.shown), mine: N(r.by) === N(me.id) || undefined, by: one(r.by) },
        talk: talk && talk.length ? talk.map((/** @type {any} */ u) => u.handle) : undefined };      // talk: whom it was put to in Messages, where it is opened; by: in a talk with an agent that agent, and not the model it answers with
    }
    return null;
  }
  return { of };
};
Object.assign(module.exports, { keysIn, same });
