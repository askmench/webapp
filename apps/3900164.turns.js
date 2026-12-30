// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The clock: when each kind of a connection is next read whole. What Mench is, in full: https://mench.com/about
'use strict';
/* Every kind a connection reads has its pace, in minutes (PACE, 3900164.js). The clock is the wall's, cut into turns of that length and shifted for each connection by its number, so that two
   connections do not come due in the same minute. A kind is due once its turn is another than the one it was last read in, however that reading was started.

   The site is updated many times a day, and each update is a new server. What was read whole, and when it was begun, is handed to it (`ended`: apps/6172865.handover.js), so that it reads neither again what the
   one before it had read a minute ago, nor leaves out what no server had the time for. What was begun and cut short is not handed on: it is read again. Of a kind nothing is known of, it is read
   where its turn came within `grace` before the start, and else at its next one. */
const N = Number;
/** @param {{ grace: () => number, quick?: number, now: () => number, ended: Map<string, number> }} given `grace` in milliseconds, asked for when it is needed; `quick`: 1 but in a check, where an hour passes in seconds */
module.exports = ({ grace, quick = 1, now, ended }) => {
  /** @type {Map<string, number>} */ const begun = new Map();      // by connection and kind: when it was last begun to be read
  const key = /** @param {any} conn @param {string} kind */ (conn, kind) => N(conn) + ':' + kind;
  const turn = /** @param {any} conn @param {number} pace @param {number} t */ (conn, pace, t) => Math.floor((t * quick / 60000 + (N(conn) * 7919) % pace) / pace);
  return {
    /** @param {any} conn @param {string} kind */ begins: (conn, kind) => { begun.set(key(conn, kind), now()); },
    /** It was read whole, from this moment on @param {any} conn @param {string} kind @param {number} from */ ends: (conn, kind, from) => { ended.set(key(conn, kind), from); },
    /** @param {any} conn @param {string} kind @param {number} pace in minutes */
    due(conn, kind, pace) { const k = key(conn, kind), last = begun.get(k) || ended.get(k) || now() - grace() / quick; if (!begun.has(k)) begun.set(k, last); return turn(conn, pace, now()) > turn(conn, pace, last); },
  };
};
