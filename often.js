// @ts-check
// How often: so many times in an hour, for each member (or address, or connection). What somebody did is counted in this server's
// memory alone, and forgotten an hour later. What Mench is: https://mench.com/about
//
//   const intents = often(30);  if (!intents(me.id)) throw …      may they once more? then it is counted
//   intents(id, 5)              another most, this time
//   intents.did(id)             when they did, within the hour: a list of times
//   intents.back(id)            the last one is not counted after all
'use strict';
/** @param {number | (() => number)} [most] how many: a number, or what gives it (a number of the ledger is read each time, numbers.js) @param {{ span?: number, now?: () => number }} [how] */
module.exports = (most = Infinity, { span = 3600000, now = Date.now } = {}) => {
  /** @type {Map<string | number, number[]>} */ const times = new Map();
  /** @param {string | number} who */
  const did = who => { const t = now(); return (times.get(who) || []).filter(x => t - x < span); };
  /** @param {string | number} who @param {number | (() => number)} [upTo] @param {number} [n] how many at once */
  const may = (who, upTo = most, n = 1) => {
    const t = now(), had = did(who); if (had.length >= (typeof upTo === 'function' ? upTo() : upTo)) return false;
    if (times.size > 5000) for (const [k, v] of times) if (t - v[v.length - 1] >= span) times.delete(k);
    times.set(who, [...had, ...Array(n).fill(t)]); return true;
  };
  /** @param {string | number} who */
  const back = who => { const had = did(who).slice(0, -1); if (had.length) times.set(who, had); else times.delete(who); };
  return Object.assign(may, { did, back });
};
