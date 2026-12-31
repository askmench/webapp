#!/usr/bin/env node
// @ts-check
// https://mench.com/@3904406 Loops
// Which of the changes a loop proposed to the code hold: those with which every test passes (.github/workflows/trial.yml). What Mench is, in full: https://mench.com/about
//
// The changes stand on a branch loop/code-…, a commit for each part of the code that was read (apps/3904406.codecheck.js). They are put on main as it is now and tried, all of them at once first;
// where that fails, each half of them by itself, and so on, until every one that fails is left out. So one bad change costs none of the others its place, and what is left was tried together.
//
//   node tools/trial.js try <branch>            tries them. Writes for the next step (GITHUB_OUTPUT): state, success where some passed, failure where none did, error where main itself fails;
//                                               on, the commit of main they were tried on; kept, the commits that passed; of, how many there were
//   node tools/trial.js make <on> <commit...>   puts these on that commit again, one after the other, and stands there. The step that may write does this by itself: the tests run what the
//                                               commits say, so theirs may write nothing
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }).trim(), node = (/** @type {string[]} */ ...a) => execFileSync(process.execPath, a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const TESTS = (process.env.TRIAL_TESTS || 'npm test').split(' '), ROUNDS = 3;      // (rounds: how often it begins again because somebody pushed to main meanwhile)

// Several of them add a line at one place of the tray: both lines stand then
const UNION = path.join(os.tmpdir(), 'trial.attributes'); fs.writeFileSync(UNION, 'tray.js merge=union\n');
/** These commits on that one, each with the entities its new texts get (tools/words.js). false where one no longer fits there @param {string} on @param {string[]} list */
function make(on, list) {
  git('checkout', '-q', '-f', '--detach', on);
  for (const c of list) {
    if (spawnSync('git', ['-c', 'core.attributesFile=' + UNION, 'cherry-pick', c], { stdio: 'ignore' }).status !== 0) { spawnSync('git', ['cherry-pick', '--abort'], { stdio: 'ignore' }); git('reset', '-q', '--hard'); return false; }
    if (fs.existsSync('tools/words.js')) node('tools/words.js', '--write');
    if (git('status', '--porcelain')) git('commit', '-q', '-a', '--amend', '--no-edit');
  }
  return true;
}
/** What the tray lays @returns {Record<string, any>} */
const tray = () => fs.existsSync('tray.js') ? JSON.parse(node('-p', 'JSON.stringify(require(process.cwd() + "/tray.js"))')) : {};
/* What nobody read may lay a new entity, the name it comes from and a text of the site, and nothing else. Whatever else stands in the tray is written on Mench in the name of somebody who has read
   it, places what is there already, which can give somebody a right, or takes something away */
const LAYS = ['entities', 'named', 'texts'], same = (/** @type {any} */ a, /** @type {any} */ b) => JSON.stringify(a) === JSON.stringify(b);
const laysOnly = (/** @type {Record<string, any>} */ was, /** @type {Record<string, any>} */ now) => [...new Set([...Object.keys(was), ...Object.keys(now)])].every(k => same(was[k], now[k])
  || (LAYS.includes(k) && !!now[k] && (Array.isArray(was[k]) ? was[k].every((/** @type {any} */ x) => now[k].some((/** @type {any} */ y) => same(x, y))) : Object.entries(was[k] || {}).every(([h, t]) => now[k][h] === t))));

/** Which of them hold on `on`, each tried with those kept before it @param {string} on @param {string[]} all @param {(list: string[]) => boolean} holds */
function sift(on, all, holds) {
  const kept = /** @type {string[]} */ ([]);
  /** `fails`: it is known already that they do not hold together @param {string[]} list @param {boolean} [fails] @returns {boolean} */
  const look = (list, fails = false) => {
    if (!list.length) return true;
    if (!fails && holds([...kept, ...list])) { kept.push(...list); return true; }
    if (list.length === 1) return false;
    const half = list.length >> 1, first = look(list.slice(0, half));
    look(list.slice(half), first); return false;             // (where the first half holds as it is, the fault is in the second)
  };
  look(all); return kept;
}
function trial(/** @type {string} */ branch) {
  const name = (/** @type {string} */ c) => git('log', '-1', '--format=%h %s', c).slice(0, 120), main = () => { git('fetch', '-q', 'origin', 'main'); return git('rev-parse', 'origin/main'); };
  let on = main(), kept = git('rev-list', '--reverse', '--no-merges', on + '..' + branch).split('\n').filter(Boolean); const of = kept.length;
  const holds = (/** @type {string[]} */ list) => {
    git('checkout', '-q', '-f', '--detach', on); const was = tray(), fits = make(on, list); let ok = false;
    try { ok = fits && laysOnly(was, tray()) && spawnSync(TESTS[0], TESTS.slice(1), { stdio: 'inherit' }).status === 0; } catch (e) { /* a tray that no longer reads */ }
    console.log('\n' + (ok ? 'PASS' : !fits ? 'DOES NOT FIT' : 'FAILS') + ' on ' + on.slice(0, 8) + ':' + (list.length ? '\n  ' + list.map(name).join('\n  ') : ' main itself') + '\n'); return ok; };
  for (let round = 1; kept.length && round <= ROUNDS; round++) { kept = sift(on, kept, holds); const now = main(); if (now === on) break; if (round < ROUNDS) on = now; }      // (what passed on a main that has moved on is tried on the new one)
  const state = kept.length ? 'success' : holds([]) ? 'failure' : 'error';
  console.log(state + ': ' + kept.length + ' of ' + of + ' pass every test'); return { state, on, kept: kept.join(' '), of };
}
module.exports = { make, sift, laysOnly, trial };

if (require.main === module) {
  const [what, at, ...list] = process.argv.slice(2);
  if (what === 'make' && at) process.exit(make(at, list) ? 0 : 1);
  else if (what === 'try' && at) { const out = Object.entries(trial(at)).map(([k, v]) => k + '=' + v + '\n').join(''); if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out); else console.log(out); }
  else { console.error('node tools/trial.js try <branch> | make <commit of main> <commit...>'); process.exit(2); }
}
