// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The clock: when each kind of a connection is next read whole. What Mench is, in full: https://mench.com/about
'use strict';
/* Every kind a connection reads has its pace, in minutes (PACE, 3900164.js). The clock is the wall's, cut into turns of that length and shifted for each connection by its number, so that two
   connections do not come due in the same minute. A kind is due once its turn is another than the one it was last read in, however that reading was started.

   The site is updated many times a day, and each update is a new server. When a kind was last read whole is on Mench (3900164.doing.js), and is asked at every look, so no server reads again what another
   had read a minute ago, nor leaves out what no server had the time for. What was begun and cut short is not there: it is read again. A kind that was never read whole is read where its turn came within
   `grace` before the start, and else at its next one. */
const N = Number;
/** @param {{ grace: () => number, quick?: number, now: () => number }} given `grace` in milliseconds, asked for when it is needed; `quick`: 1 but in a check, where an hour passes in seconds */
module.exports = ({ grace, quick = 1, now }) => {
  /** @type {Map<string, number>} */ const begun = new Map();      // by connection and kind: when it was last begun to be read
  const key = /** @param {any} conn @param {string} kind */ (conn, kind) => N(conn) + ':' + kind;
  const turn = /** @param {any} conn @param {number} pace @param {number} t */ (conn, pace, t) => Math.floor((t * quick / 60000 + (N(conn) * 7919) % pace) / pace);
  return {
    /** @param {any} conn @param {string} kind */ begins: (conn, kind) => { begun.set(key(conn, kind), now()); },
    /** A reading of it that was begun came to nothing: it is due again, as if it had not been begun @param {any} conn @param {string} kind */ again: (conn, kind) => { begun.set(key(conn, kind), 1); },
    /** @param {any} conn @param {string} kind @param {number} pace in minutes @param {number} [read] when the last whole reading of it began, as Mench has it */
    due(conn, kind, pace, read = 0) { const k = key(conn, kind), last = Math.max(begun.get(k) || 0, read) || now() - grace() / quick; begun.set(k, last); return turn(conn, pace, now()) > turn(conn, pace, last); },
  };
};
