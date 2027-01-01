#!/usr/bin/env node
// @ts-check
// https://mench.com/@5700030 Render
// What is pushed to main goes live together (.github/workflows/live.yml runs this after every push). What Mench is, in full: https://mench.com/about
//
// The site runs the branch `live`, and this moves `live` up to main, a quarter of an hour after it last moved at the earliest. So what many push within that time restarts the site once, and in
// a quiet hour a push goes live at once. What cannot wait is put live by hand, and nothing here minds: git push origin origin/main:live
// Which branch it runs the site says itself (/healthz). While that is another, every push is live by itself and `live` only goes along, so the host can be told to build it at any time; and while
// the site does not answer, nothing waits: what comes may be its repair.
'use strict';
const { gh } = require('./pushed'), EVERY = 15 * 60, AGAIN = 30;      // seconds
const site = () => fetch('https://mench.com/healthz', { signal: AbortSignal.timeout(10000) }).then(r => r.headers.get('x-branch') || '', () => '');

/** Moves `live` once its time has come. → whether it holds all of main. `ask`: GitHub's API of this repository, as text
 * @param {{ ask?: (at: string, ...more: string[]) => Promise<any>, runs?: () => Promise<string>, now?: () => number, sleep?: (s: number) => Promise<any>, say?: (line: string) => void }} [how] */
async function live({ ask = gh, runs = site, now = () => Date.now() / 1000, sleep = s => new Promise(r => setTimeout(r, s * 1000)), say = console.log } = {}) {
  const branch = await runs(), every = branch === 'live' ? EVERY : 0, head = async (/** @type {string} */ b) => String(JSON.parse(await ask('git/ref/heads/' + b)).object.sha); say('the site runs ' + (branch || 'nothing it says'));
  for (let i = 0; i < 10; i++) { let left = AGAIN;      // (somebody may move it by hand meanwhile, and GitHub may not answer)
    try {
      const main = await head('main'), at = await head('live'); if (at === main) { say('live holds all of main, ' + main.slice(0, 8)); return true; }
      const [{ timestamp: moved }] = JSON.parse(await ask('activity?ref=live&per_page=1')), wait = Math.ceil(Date.parse(moved) / 1000 + every - now()); say('main is at ' + main.slice(0, 8) + ', live at ' + at.slice(0, 8) + ' since ' + moved + (wait > 0 ? ': ' + wait + ' s to go' : ''));
      if (wait <= 0) { await ask('git/refs/heads/live', '-X', 'PATCH', '-f', 'sha=' + main); say('live is at ' + main.slice(0, 8) + ' now'); return true; }
      left = wait;
    } catch (e) { say('not done: ' + String(/** @type {any} */ (e).message).slice(0, 300)); }
    await sleep(left);
  }
  return false;
}
module.exports = { live };

if (require.main === module) live().then(ok => { if (!ok) { console.error('GitHub did not move live up to main. What main holds and live does not is not on the site: git push origin origin/main:live'); process.exit(1); } });
