// @ts-check
// What a change sets off: which works follow when something is written or happens, as Mench lists them.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An intent is written from many places: the New window, Tasks, Messages, the API, a change of many at once. What follows is said once, on
   Mench, and done here:

     @WhatAChangeSetsOff            the list of what can happen, such as @WhenAnIntentIsWritten
       @WhenAnIntentIsWritten       and under each what is done then, in the order of the list
         @AskTheAIItNames           a work: something this code can do

   A work taken off a list on Mench is done there no more; one placed under another is done there too, where what happened has what the work
   needs (`needs`: an intent that was written, somebody it is for). So a place that writes only says what happened:

     const did = await after('WhenAnIntentIsWritten', { site, me, done });      did.AskTheAIItNames: what the work gave back

   What was written before, and is only given back to whoever sent it a second time (once.js), sets nothing off again: `done` says so (`again`).

   A work never undoes what was written: one that fails says so in the log, and the next is done. Whoever writes and sets nothing off (an import, an
   AI model's own answer, what a loop keeps) is named with the reason in apps/7931624.test.js, and no other place may write an intent without a word here.

   A loop starts by the same list: whatever happens is told to `also`, which runs the loops that name it (apps/3904406.happens.js). A changed reservation is found by a look of its own (apps/3904406.starts.js). */
const entities = require('../entities');

/** @typedef {{ needs: string[], does: (x: any) => any }} Work
    @param {{ q: Mench.Query, made: (what: string, make: () => Promise<any>) => Promise<any>, works: Record<string, Work>, error?: (line: string) => void, also?: (what: string, x: any) => void }} x */
module.exports = ({ q, made, works, error = line => console.error(line), also = () => {} }) => {
  const byBirth = new Map(Object.entries(works).map(([k, w]) => [k.toLowerCase(), { key: k, ...w }]));
  /** what can happen, by the handle it was born with → the works under it, in Mench's order */
  const listed = () => made('what a change sets off', async () => {
    const tree = await entities.tree(q, 'WhatAChangeSetsOff', 2); if (!tree) throw new Error('Mench has no list of what a change sets off');
    return new Map(tree.kids.map(e => [e.born, e.kids.map(w => w.born).filter(b => byBirth.has(b))]));
  });
  /** @param {string} what @param {Record<string, any>} x @returns {Promise<Record<string, any>>} */
  async function after(what, x) {
    /** @type {Record<string, any>} */ const out = {}; let list; if (x.done && x.done.again) return out; also(what, x);      // (never waited for)
    try { list = (await listed()).get(what.toLowerCase()) || []; } catch (e) { error('[sets off] ' + what + ': ' + String((e && /** @type {any} */ (e).message) || e).slice(0, 200)); return out; }
    for (const b of list) {
      const w = /** @type {any} */ (byBirth.get(b)); if (w.needs.some(k => x[k] === undefined || x[k] === null)) continue;
      try { out[w.key] = await w.does(x); } catch (e) { error('[sets off] ' + w.key + ', after ' + what + ': ' + String((e && /** @type {any} */ (e).message) || e).replace(/\S+@\S+\.\S+/g, '…').slice(0, 200)); }
    }
    return out;
  }
  return { after, listed };
};
