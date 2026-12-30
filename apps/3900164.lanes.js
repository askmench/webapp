// @ts-check
// Lanes: how a connection asks another service no faster than it allows. Each account has one, for as long as the server runs: its
// requests start at least `gap` milliseconds apart, in the order they came, none before the moment the service asked to be left alone
// until (`until`, which its answers push forward), and at most `atOnce` are out at a time where that is said.
// What Mench is: https://mench.com/about
//
//   const laneFor = lanes({ gap, sleep, now }), lane = laneFor('an account'); await lane.enter(); … ask …
//   where atOnce counts: await lane.take() before, lane.give() after
'use strict';
/** @typedef {{ next: number, until: number, busy: number, made: number, limited: number, enter: () => Promise<void>, take: () => Promise<void>, give: () => void }} Lane */
/** @param {{ gap: number, atOnce?: number, sleep: (ms: number) => Promise<any>, now: () => number }} how @returns {(key: string) => Lane} */
module.exports = ({ gap, atOnce = Infinity, sleep, now }) => {
  /** @type {Map<string, Lane>} */ const lanes = new Map();
  return key => {
    const had = lanes.get(key); if (had) return had;
    /** @type {(() => void)[]} */ const waiting = [];
    let door = Promise.resolve();                              // through it one at a time, so the gaps are kept in the order the requests came
    /** @type {Lane} */
    const lane = { next: 0, until: 0, busy: 0, made: 0, limited: 0,
      enter() { const mine = door.then(async () => { for (let at; (at = Math.max(lane.next, lane.until)) > now();) await sleep(at - now()); lane.next = now() + gap; lane.made++; }); door = mine.catch(() => {}); return mine; },
      async take() { while (lane.busy >= atOnce) await new Promise(r => { waiting.push(() => r(null)); }); lane.busy++; },
      give() { lane.busy--; const r = waiting.shift(); if (r) r(); } };
    if (lanes.size > 2000) lanes.clear();
    lanes.set(key, lane); return lane;
  };
};
