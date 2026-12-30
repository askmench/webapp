// @ts-check
// https://mench.com/@7885069 Numbers That Decide
// How often: so many times in an hour, for each member (or address, or connection). What somebody did is counted in this server's
// memory, handed to the one that takes its place (apps/6172865.handover.js), and forgotten an hour later. What Mench is: https://mench.com/about
//
//   const intents = often(30);  if (!intents(me.id)) throw …      may they once more? then it is counted
//   intents(id, 5)              another most, this time
//   intents.did(id)             when they did, within the hour: a list of times
//   intents.back(id)            the last one is not counted after all
'use strict';
const handover = require('./apps/6172865.handover');
/* Every one there is, by a name that is the same on the next server: the file it stands in and how its limit is written there ("server.js () => MAY.intents"), and where several
   are written alike, which of them it is. One that is written otherwise by then begins at none. */
/** @type {Map<string, { times: Map<string | number, number[]>, did: (who: string | number) => number[] }>} */ const all = new Map();
/** @param {any} most */
const nameOf = most => { const at = /([\w.-]+\.js):\d+/.exec(String(new Error().stack).split('\n').slice(1).find(l => !l.includes(__filename)) || ''), name = (at ? at[1] : '') + ' ' + most; let n = 1; while (all.has(name + ' ' + n)) n++; return name + ' ' + n; };
handover.keeps('this hour', {
  give: () => Object.fromEntries([...all].map(([name, x]) => [name, [...x.times.keys()].map(who => [who, x.did(who)]).filter(([, t]) => /** @type {number[]} */ (t).length)]).filter(([, list]) => list.length)),
  take: was => { for (const [name, list] of Object.entries(was)) { const x = all.get(name); if (x) for (const [who, times] of list) x.times.set(who, [...times, ...x.did(who)]); } } });
/** @param {number | (() => number)} [most] how many: a number, or what gives it (a number of Mench is read each time, numbers.js) @param {{ span?: number, now?: () => number }} [how] */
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
  if (span >= 3600000) all.set(nameOf(most), { times, did });
  return Object.assign(may, { did, back });
};
