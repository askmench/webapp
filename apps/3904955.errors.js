// @ts-check
// App 3904955 on mench.com: Test Cases (@TestCases). What goes wrong again and again. What Mench is, in full: https://mench.com/about
'use strict';
/* An error that is only a line of the server's log is one nobody reads: one stood there every half hour for two days. So every line that says one is heard here, by its
   kind: its words without what differs from one time to the next (a number, a name, an address, what stands in quotes), so nothing private is kept either. A kind that
   comes as often within a day as @ErrorsOfAKind says fails a test case, and so becomes a task (3904955.tasks.js). They are kept in memory alone: a new server listens
   anew, and one comes with every change of the code, the one that puts it right among them. */
const ERRORS = require('../numbers')({ again: 'ErrorsOfAKind' }), DAY = 86400000;
/** @param {string} text */
const kindOf = text => text.split('\n')[0].replace(/https?:\/\/\S+|\S+@\S+|[@#][\w.]+|"[^"]*"|“[^”]*”|`[^`]*`/g, '…').replace(/\b(?=\w*\d)\w+\b/g, '…').replace(/…(?:[\s,.:;()/-]*…)+/g, '…').replace(/\s+/g, ' ').trim().slice(0, 200);

const errors = ({ now = Date.now } = {}) => {
  const met = /** @type {Map<string, number[]>} */ (new Map()), today = (/** @type {number[]} */ at) => at.filter(t => now() - t < DAY);
  /** a line that says an error @param {any[]} said */
  function heard(...said) {
    const kind = kindOf(said.map(x => (x && x.message) || String(x)).join(' ')), at = today(met.get(kind) || []); at.push(now());
    met.delete(kind); met.set(kind, at.slice(-1000)); if (met.size > 300) met.delete([...met.keys()][0]);      // (the kinds that came last are held in memory)
  }
  /** the kinds that came again and again within a day, the most frequent first */
  const again = () => [...met].map(([kind, at]) => ({ kind, times: today(at).length })).filter(x => x.times >= ERRORS.again).sort((a, b) => b.times - a.times);
  return { heard, again };
};
module.exports = Object.assign(errors, { kindOf });
