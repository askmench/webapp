// App 7704294 on mench.com, Genie AI: each draft held against what the team answered.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody answers a guest in words of their own, in Messages or where the guest booked, and nobody says whether what Genie AI had written would have done. What was answered says it: the same in all that counts, or something
   else. The cheapest version of the AI model that reads for this member, of those good enough for it (`light`, apps/3467924.js feature), is asked about several drafts at once (#HoldADraftAgainstWhatWasSent), in the hours in which Genie AI
   learns (apps/7704294.learns.js) and before it does: an answer that says the same is none to learn from.

   What it says stands where a person's word stands: the reading on the list @GenieDraftWasGood or @GenieDraftWasNotGood, or on @GenieDraftCannotBeHeld where what was answered is about something else, its value why. It is written by that
   AI model, and so known from what a person says, which beats it, whichever was said last (lookBack, apps/7704294.js; wasRight, apps/7970735.js). Each is held once, some time after the answer, so that a second message of the team counts
   with the first. */
const mench = require('../interactions'), { LISTED_INTENT: LISTED } = require('../ids'), { objectOf } = require('./7704294.asks');
const Sx = require('../say');
const skill = require('../skills').reads({ HoldADraftAgainstWhatWasSent: { may: 'space', lists: { drafts: 'number, asked, draft, answered' }, holds: ['"drafts"', '"number"', '"would"', '"why"'], both: true } });      // what the model is told, as Mench has it
const MAY = require('../numbers')({ once: 'DraftsHeldAtOnce', wait: ['HoursBeforeADraftIsHeld', 3600], open: 'DraftsLookedAtInOneTurn' });
const N = Number, ROUNDS = 3, SAYS = { yes: 'good', no: 'bad' };      // ROUNDS: how many questions one look asks at most
const one = (v, most) => String(v ?? '').replace(/[\u200b\u2060]/g, '').replace(/\s+/g, ' ').trim().slice(0, most);

/** What the model said of each, by its number: Map(1 → { is: 'good' | 'bad' | 'none', why }), for so many drafts; one it says nothing of cannot be told. null where it cannot be read @param {any} raw @param {number} count */
function readHeld(raw, count) {
  const j = objectOf(raw); if (!j || !Array.isArray(j.drafts)) return null; const at = new Map(j.drafts.map(d => [Math.round(N(d && d.number)), d]));
  return new Map(Array.from({ length: count }, (x, i) => { const d = at.get(i + 1) || {}, is = SAYS[String(d.would || '').trim().toLowerCase()] || 'none'; return [i + 1, { is, why: is === 'good' ? '' : one(d.why, 200).replace(/[@#]/g, '') }]; }));
}
/** which readings wait to be held: with an answer, that nobody said anything of. One that was changed before it was sent is held too: a word more or less changes nothing @param {any[]} list */
const open = list => list.filter(x => x.reply && !x.said && !x.held && ['read', 'edited'].includes((x.states[0] || {}).state));

/* `genie`: { entities, feature } of apps/7704294.js; `answered`, `people`: answeredWith and byPeople of apps/7704294.learns.js */
module.exports = ({ q, inbox, ai, genie, answered, people, log = () => {}, now = () => Date.now() }) => {
  /** Holds what can be held of these readings of a space (lookBack), and says it on each of them (held, why). How many that were @param {any} site @param {any} me @param {any} p @param {any[]} list */
  async function hold(site, me, p, list) {
    const U = await genie.entities(), lists = { good: U.good, bad: U.bad, none: U.unheld }; if (!U.good || !U.bad || !U.unheld || !skill.has('HoldADraftAgainstWhatWasSent')) return 0;      // (the last: none is held before whoever runs Mench said yes to how)
    const some = open(list).sort((a, b) => b.id - a.id).slice(0, MAY.open); if (!some.length) return 0;
    const heads = new Map((await mench.intents(q, { id: [...new Set(some.map(x => x.head))] }, 'id, hashtag')).map(h => [N(h.id), h.hashtag])), threads = new Map(), out = [];
    for (const x of some) { const tag = heads.get(x.head); if (!tag) continue; if (!threads.has(tag)) threads.set(tag, await inbox.thread(site, me, tag).catch(() => null)); const th = threads.get(tag), a = th && th.ok ? answered(th, x.message, (x.by || {}).handle) : null;
      if (a && a.at <= now() / 1000 - MAY.wait) out.push({ x, head: x.head, answered: a.text, by: a.by || (x.states[0] || {}).state === 'edited' }); }
    const all = people(out); let n = 0;
    for (let i = 0; i < ROUNDS && i * MAY.once < all.length; i++) {
      const its = all.slice(i * MAY.once, (i + 1) * MAY.once); let held = null;
      const made = await ai.feature(site, me, genie.feature, { light: true, ...skill.both('HoldADraftAgainstWhatWasSent', { space: p.name, drafts: its.map((c, k) => ({ number: k + 1, asked: one(c.x.asked, 800), draft: one(c.x.reply, 1200), answered: c.answered })) }), limits: [';@' + p.handle],
        title: () => (its.length === 1 ? Sx('Say1DraftHeldAgainstWhatWasSent46a9', "1 {draft} held against what was sent") : Sx('SayDraftsHeldAgainstWhatWasSent6kxu', "{} {drafts} held against what was sent", its.length)),
        reshape: raw => { held = readHeld(raw, its.length); return !held ? '' : [...held].map(([k, h]) => k + '. ' + (h.is === 'good' ? Sx('SayItWouldHaveDone93cj', "It would have done.") : h.is === 'bad' ? Sx('SayItWouldNotHaveDone2slz', "It would not have done.") : Sx('SayThatCannotBeTold5kwu', "That cannot be told.")) + (h.why ? ' ' + h.why : '')).join('\n'); }, more: () => its.map(c => '#' + c.x.tag) });
      if (!made || !held) return n;
      for (const [k, h] of held) { const { x } = its[k - 1]; await mench.write(q, site.id, N(made.by.id), LISTED, { entity_out: lists[h.is], intent_in: x.id, ...(h.why ? { value: h.why } : {}) }); Object.assign(x, { held: h.is, why: h.why }); n++; }
    }
    if (n) log('[genie] ' + n + ' drafts of space ' + p.id + ' were held against what was sent'); return n;
  }
  return { hold };
};
Object.assign(module.exports, { readHeld, open });
