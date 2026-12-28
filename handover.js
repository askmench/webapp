// @ts-check
// What a server has in its memory and Mench does not hold, handed to the server that takes its place. What Mench is, in full: https://mench.com/about
'use strict';
/* An update of the site ends one server and begins another, many times a day, and what somebody did in the last hour, by which it is said how often they may do it
   again, would be forgotten each time. So a server that starts asks the one that still answers, at the address of the site and before anybody is answered by itself
   (server.js, takeOver). The question is signed with the site key, so nobody else is given anything. Nothing of it is written down: it goes from one memory to the next.

   What is worth keeping for longer than that is no business of this file: it goes on the ledger.

     handover.keeps('name', { give: () => …, take: was => { … } })      what a module gives, as JSON holds it, and what it does with what the one before it gave
     handover.map('name', map)                                       the same of a Map: what this server does not know itself is taken over */
/** @type {Map<string, { give: () => any, take: (was: any) => void }>} */ const kept = new Map();
/** @param {string} what @param {{ give: () => any, take: (was: any) => void }} how */
const keeps = (what, how) => { kept.set(what, how); };
/** @param {string} what @param {Map<any, any>} map */
const map = (what, map) => { keeps(what, { give: () => [...map], take: was => { for (const [k, v] of was) if (!map.has(k)) map.set(k, v); } }); return map; };

/** all of it */
const give = () => Object.fromEntries([...kept].map(([what, x]) => [what, x.give()]));
/** what the server before gave: each part to whoever keeps it. Gives which held something @param {any} all */
function take(all) {
  const out = [];
  for (const [what, x] of kept) if (all && all[what] && Object.keys(all[what]).length) { try { x.take(all[what]); out.push(what); } catch (e) { console.error('[handover] ' + what + ' was not taken over: ' + /** @type {any} */ (e).message); } }
  return out;
}

/* The question: "<the moment>.<its signature>", good for a minute */
const HEADER = 'x-mench-handover', GOOD = 60000;
/** @param {(text: string) => Promise<string>} sign */
const word = async (sign, at = Date.now()) => at + '.' + await sign('handover:' + at);
/** @param {any} said @param {(text: string) => Promise<string>} sign */
const holds = async (said, sign, now = Date.now()) => { const m = /^(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(String(said || '')); return !!m && Math.abs(now - Number(m[1])) <= GOOD && await sign('handover:' + m[1]) === m[2]; };
/** asks the server that answers at this address, and takes what it gives @param {string} url @param {(text: string) => Promise<string>} sign */
async function ask(url, sign, wait = 6000) {
  const r = await fetch(url, { headers: { [HEADER]: await word(sign), accept: 'application/json' }, signal: AbortSignal.timeout(wait), redirect: 'error' });
  return r.ok ? take(await r.json()) : [];
}
module.exports = { HEADER, keeps, map, give, take, word, holds, ask };
