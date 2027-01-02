// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A reading that its app turned away is begun again by itself. What Mench is, in full: https://mench.com/about
'use strict';
/* An app says now and then that it is asked too often, or does not answer: Google did so to a mailbox a minute after it was signed in to. The reading ends there, and the kinds it had still to read were
   read only at their next turn of the clock, which for a mailbox is hours away. So such a reading is begun again by itself:

     after some minutes      @MinutesUntilARefusedReadingIsReadAgain, and that many more each time in a row
     so many times           @TimesARefusedReadingIsReadAgain in a row at the most; then it waits for its next turn of the clock, as any reading does
     what is read again      the kinds that reading had not read to their end, and nothing it had
     not                     a proof and what a loop started, which go at a pace of their own; a reading that stopped for anything else, which waiting does not repair

   A reading that goes well ends the row. How often in a row is kept for as long as the server runs: a new server begins at none, and the clock's turn stands behind it. */
const REPAIRS_ITSELF = ['busy', 'network'], OWN_PACE = ['proof', 'loop'];
/**
 * @param {{ after: () => number, times: () => number, again: (conn: any, births: string[], how: string) => void, self?: (born: string) => boolean, timer?: (f: () => void, ms: number) => any, log?: (m: string) => void }} given
 *   after: how long it waits the first time, in milliseconds; times: how many times in a row; again: what makes these kinds of a connection due (`how`: as the reading that ended was begun);
 *   self: a kind that is read with every reading, and is never due by itself
 */
module.exports = ({ after, times, again, self = () => false, timer = setTimeout, log = () => {} }) => {
  /** @type {Map<number, { n: number, wait: object }>} */ const row = new Map();      // by connection: how many readings in a row its app turned away, and the wait that is the last of them
  return {
    /** A reading ended. run: { state, kinds: [{ born, state }] }; how: how it was begun; away: what its app answered where it ended on that ('busy', 'network', …), '' where it did not
        @param {any} conn @param {any} run @param {string} how @param {string} away @returns {number} in how many milliseconds it is begun again, 0 where it is not */
    ended(conn, run, how, away) {
      const id = Number(conn.id); if (run.state === 'done') row.delete(id);
      if (run.state !== 'failed' || !REPAIRS_ITSELF.includes(away) || OWN_PACE.includes(how)) return 0;
      const n = ((row.get(id) || {}).n || 0) + 1, births = run.kinds.filter((/** @type {any} */ k) => k.state !== 'done' && !self(k.born)).map((/** @type {any} */ k) => k.born);
      if (n > times() || !births.length) { row.delete(id); return 0; }
      const mine = {}, wait = after() * n; row.set(id, { n, wait: mine });
      const t = timer(() => { if ((row.get(id) || {}).wait === mine) again(conn, births, how); }, wait); if (t && t.unref) t.unref();      // (one that went well meanwhile, or was turned away once more, is not read again for this wait)
      log('[pms] connection ' + id + ' is read again in ' + Math.round(wait / 60000) + ' minutes, ' + n + ' of ' + times() + ' times, since its app ' + (away === 'busy' ? 'said it is asked too often' : 'did not answer') + ': ' + births.join(', '));
      return wait;
    },
    /** how many readings in a row of this connection were turned away @param {any} id */ row: id => (row.get(Number(id)) || {}).n || 0,
  };
};
