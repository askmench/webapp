// @ts-check
// https://mench.com/@4341 Interactions
// What is sent is done once, however often it arrives. What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody presses Publish, the connection breaks or the server is stopped for an update, and they press again: nobody can tell whether the first one arrived. So whoever sends something gives it a name of its
   own and says how often it was sent, in the header x-mench-once: k3v9x1q7.1. Where no answer comes, the same thing is sent again under the same name: k3v9x1q7.2 (post, page/start.js). Then nothing is
   written, asked of an AI model or paid a second time, and whoever sent it gets the answer the first one had.

     await once(who, said, work, shared)   what `work` gave, or what it gave whoever came before under that name. `who`: the member, or the address of a visitor; `said`: the header;
                                           `shared`: asked after `work`, whether its answer may be given a second time. One that came with a cookie may not: whoever comes after does it themselves
     once.before()                         whether what is being done was sent before, and this server knows no answer to it: the one that took it is gone. publish.js asks Mench then whether its words
                                           were written

   An answer is known here for ten minutes: it is on its way to whoever sent it, and what it wrote stands on Mench. A refusal is no answer to keep: nothing was done. */
const { AsyncLocalStorage } = require('node:async_hooks');
const KNOWN = 600000, MOST = 5000, NAME = /^([A-Za-z0-9_-]{8,64})\.([1-9]\d{0,2})$/;
const sent = new AsyncLocalStorage(), /** @type {Map<string, { at: number, answer: Promise<{ gave: any } | null> }>} */ held = new Map();
/** @template T @param {string | number} who @param {any} said @param {() => Promise<T>} work @param {() => boolean} [shared] @returns {Promise<T>} */
async function once(who, said, work, shared = () => true) {
  const m = NAME.exec(String(said || '')); if (!m) return sent.run({ before: false }, work);
  const name = who + ' ' + m[1], now = Date.now(), had = held.get(name); if (had && now - had.at < KNOWN) { const one = await had.answer; if (one) return one.gave; }
  for (const [k, x] of held) { if (held.size < MOST && now - x.at < KNOWN) break; held.delete(k); }      // (the oldest stands first)
  const gone = () => { if ((held.get(name) || {}).answer === answer) held.delete(name); return null; }, doing = sent.run({ before: Number(m[2]) > 1 }, async () => work());
  const answer = doing.then(gave => (shared() ? { gave } : gone())); held.delete(name); held.set(name, { at: now, answer }); answer.catch(gone);
  return doing;
}
once.before = () => !!(sent.getStore() || {}).before;
module.exports = once;
