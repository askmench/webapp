// @ts-check
// App 3467924 on mench.com: AI models (@AllAIModels). What an edit of an intent means for the answers AI models wrote to it. What Mench is, in full: https://mench.com/about
'use strict';
/* An edit asks an AI model only what it adds (wakeApps, apps/3467924.js), whoever makes it: one somebody else names in an intent they may change answers them, with their own key. What Mench holds of the answers that are there
   decides two things more:

     answered(p, all)        [{ app, model, was, kind, whole }], the models that answered these very words before. One whose name was taken out and put back is not asked, and not paid, a second time. What it answered is the
                             intent as it stood then. Which other models it named is no part of the words, and anything else is: a command, a photo, a limit. `whole`: and it named the same ones
     follow(site, me, id)    an intent that is kept to some from now on keeps what AI models answered to them too. An answer that other people may read is written anew with the limits of the intent, and so is every idea
                             written with it. One that is for whoever asked alone stays theirs, and so does what a person wrote under it. Gives how many were changed. An intent that is opened opens none of them */
const mench = require('../interactions'), { INTENT, INCLUDES_ANY, GRANT, REPLY, NEXT } = require('../ids'), { AI_LINKS } = require('./7880038'), { SAID } = require('./3895805.tally');
const N = Number, wordsOf = (/** @type {any} */ v) => String(v ?? '').split('\n').slice(1).join('\n'), alone = { entity_in: mench.NONE, entity_out: mench.NONE };
const SAYS_WHO = ['asked', 'shared', 'paid'];                // the lines of an answer that name whoever asked, and whose key paid

/** @param {any} x what apps/3467924.js hands over */
module.exports = ({ q, pub, LIMITS, readers, apps, writersOf, marks, keepOf, half, write }) => {
  // what was answered to an intent, with its words as they stood then
  const replies = (/** @type {any} */ id, more = '') => mench.links(q, { ...alone, with: { p: 'intent_in' }, intent_out: N(id), entity_type: REPLY }, `p.id, p.version, p.body, p.entity_creator AS by${more}`, 'p.id');

  async function answered(/** @type {any} */ p, /** @type {any[]} */ all) {
    const no = await half(), rows = await replies(p.id, `, (SELECT c.value FROM mench.interactions c WHERE (c.id = l.intent_out OR c.intent_in = l.intent_out) AND c.entity_type = ${INTENT} AND c.id < p.id ORDER BY c.id DESC LIMIT 1) AS asked${no ? `, EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = p.id AND h.entity_in = ${N(no)} AND h.entity_out IS NULL AND h.intent_out IS NULL) AS half` : ''}`);
    const done = rows.filter((/** @type {any} */ r) => !r.half).map((/** @type {any} */ r) => ({ by: N(r.by), words: wordsOf(r.asked) })); if (!done.length) return [];
    const named = [p.body, ...done.map(r => r.words)].flatMap(t => [...String(t || '').matchAll(/@(\d+)/g)].map(m => N(m[1]))), wrote = await writersOf([...new Set([...done.map(r => r.by), ...named])], all);
    const ai = new Set([...all.filter(a => a.service).map(a => N(a.id)), ...wrote.map((/** @type {any} */ w) => w.id)]), same = (/** @type {any} */ t) => String(t || '').replace(/\s+/g, ' ').trim(), bare = (/** @type {any} */ t) => same(String(t || '').replace(/[-+!?:;.,|=_~^*]?@(\d+)/g, (m, id) => (ai.has(N(id)) ? ' ' : m)));
    const now = bare(p.body); return done.filter(r => bare(r.words) === now).flatMap(r => wrote.filter((/** @type {any} */ w) => w.id === r.by).map((/** @type {any} */ w) => ({ app: w.app, model: w.model, was: w.was, kind: w.kind, whole: same(r.words) === same(p.body) })));
  }

  async function follow(/** @type {any} */ site, /** @type {any} */ me, /** @type {any} */ id) {
    const want = (await readers.limitsOf([N(id)])).get(N(id)); if (!want) return 0;
    const m = await marks(), rows = await replies(id), ai = new Set((rows.length ? await writersOf([...new Set(rows.map((/** @type {any} */ r) => N(r.by)))], await apps()) : []).map((/** @type {any} */ w) => w.id)), all = rows.filter((/** @type {any} */ r) => ai.has(N(r.by))); if (!all.length) return 0;
    // with every idea written with it: what it leads to, by the same model, written after the question and before the answer
    const seen = new Set(all.map((/** @type {any} */ x) => N(x.id)));
    for (const x of all) for (const k of await mench.links(q, { ...alone, with: { p: 'intent_out' }, intent_in: N(x.id), entity_type: NEXT, 'p.body': mench.SOME, 'p.entity_creator': N(x.by), 'p.id': { over: N(id), under: N(x.id) } }, 'p.id, p.version, p.body, p.entity_creator AS by')) if (!seen.has(N(k.id))) { seen.add(N(k.id)); all.push(k); }
    const has = await readers.limitsOf(all.map((/** @type {any} */ x) => N(x.id))), open = all.filter((/** @type {any} */ x) => has.get(N(x.id)) !== want); if (!open.length) return 0;
    const grant = m.mark(GRANT), says = m.mark(AI_LINKS[0]), limits = LIMITS.map((/** @type {number} */ t) => m.mark(t)).filter(Boolean), names = await pub.lookup(q, open.map((/** @type {any} */ x) => String(x.body)), []);
    const whoIs = (/** @type {string} */ l, /** @type {string} */ mark) => (mark && l.startsWith(mark) && SAYS_WHO.includes(SAID.of(l.trim().split(/ +/).slice(1).join(' '))) ? l.slice(mark.length).split(' ')[0] : ''), limit = (/** @type {string} */ l) => limits.some((/** @type {string} */ k) => l.startsWith(k) && /^[A-Za-z0-9]/.test(l.slice(k.length)));
    const fresh = []; for (const x of open) {
      const lines = pub.named(String(x.body), names).split('\n'), who = lines.map((/** @type {string} */ l) => whoIs(l, grant) || whoIs(l, says)).find(Boolean) || '', stands = lines.filter(limit);
      if (who && stands.length === 1 && stands[0].trim() === m.mark(INCLUDES_ANY) + who) continue;      // (kept to whoever asked: it was told something others may not read)
      const [asked] = who ? await mench.entities(q, { named: who }, 'id') : [], keep = await keepOf(N(id), m, asked ? { id: N(asked.id) } : undefined); if (!keep) continue;      // (a limit that cannot be written again is none an answer takes)
      fresh.push({ id: N(x.id), text: [...lines.filter((/** @type {string} */ l) => !limit(l) && !keep.includes(l.trim())).map((/** @type {string} */ l) => (whoIs(l, says) ? grant + l.slice(says.length) : l)), ...keep].join('\n') }); }
    if (fresh.length) await write(async (/** @type {any} */ run) => { for (const x of fresh) await pub.writeOne(run, { site, me: { id: me.id, admin: true }, text: x.text, edit: x.id, trusted: true, language: 'en' }); });
    return fresh.length;
  }
  return { answered, follow };
};
