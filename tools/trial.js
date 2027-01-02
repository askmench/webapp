#!/usr/bin/env node
// @ts-check
// https://mench.com/@3904406 Loops
// Which of the changes a loop proposed to the code hold: those with which every test passes (.github/workflows/trial.yml). What Mench is, in full: https://mench.com/about
//
// The changes stand on a branch loop/…, a commit for each thing the loop did (apps/3904406.coding.js). They are put on main as it is now and tried, all of them at once first. Where
// that fails, the tests that failed say which change it was, by halves, and it is left out: so one bad change costs none of the others its place. Then every test runs on what is left, until all pass.
//
//   node tools/trial.js try <branch>            tries them. Writes for the next step (GITHUB_OUTPUT): state, success where some passed, failure where none did, error where main itself fails;
//                                               on, the commit of main they were tried on; kept, the commits that passed; of, how many there were
//   node tools/trial.js make <on> <commit...>   puts these on that commit again, one after the other, and stands there. The step that may write does this by itself: the tests run what the
//                                               commits say, so theirs may write nothing
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { execFileSync, spawnSync } = require('child_process');
const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }).trim(), node = (/** @type {string[]} */ ...a) => execFileSync(process.execPath, a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const TESTS = (process.env.TRIAL_TESTS || process.execPath + ' tools/test.js').split(' '), WHOLE = 12, ROUNDS = 3;      // (the most runs of every test, and how many of them because somebody pushed to main meanwhile)

// Several of them add a line at one place of the tray, or of the numbers the tests go by (apps/3904406.lays.js): both lines stand then
const UNION = path.join(os.tmpdir(), 'trial.attributes'); fs.writeFileSync(UNION, 'tray.js merge=union\nnumbers.test.json merge=union\n');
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
/* And it may take a line out of the tray that mench.com holds by now, which lays nothing more (apps/3904406.trayout.js): mench.com says which those are, by their sums alone, and nothing is taken on anybody's word
   but its own. Where it cannot be asked, nothing may go (TRIAL_HELD: another address to ask, or none, as a test has it) */
const TAKES = ['entities', 'links', 'apart', 'moved', 'changes'], HELD = process.env.TRIAL_HELD ?? 'https://mench.com/api/tray/held', sumOf = (/** @type {string} */ part, /** @type {any} */ x) => crypto.createHash('sha256').update(part + ' ' + JSON.stringify(x)).digest('hex').slice(0, 32);
let said = /** @type {Set<string> | null} */ (null);
const heldNow = () => { if (!said) { try { said = !HELD ? new Set() : new Set(JSON.parse(execFileSync('curl', ['-sf', '--max-time', '60', HELD], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 24 })).held); } catch (e) { said = new Set(); } } return said; };
const laysOnly = (/** @type {Record<string, any>} */ was, /** @type {Record<string, any>} */ now, /** @type {() => Set<string>} */ held = () => new Set()) => [...new Set([...Object.keys(was), ...Object.keys(now)])].every(k => same(was[k], now[k])
  || (Array.isArray(was[k]) ? Array.isArray(now[k]) && (LAYS.includes(k) || TAKES.includes(k)) && now[k].every((/** @type {any} */ y) => LAYS.includes(k) || was[k].some((/** @type {any} */ x) => same(x, y)))
      && was[k].every((/** @type {any} */ x) => now[k].some((/** @type {any} */ y) => same(x, y)) || (TAKES.includes(k) && held().has(sumOf(k, x))))
    : LAYS.includes(k) && !!now[k] && Object.entries(was[k] || {}).every(([h, t]) => now[k][h] === t)));

/** Which of these hold, each tried with those kept before it @param {string[]} all @param {(list: string[]) => boolean} holds */
function sift(all, holds) {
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
/** What fails, as the last line of the tests names it, of every test there is or of `only`: [] where all pass. '?' where nothing is named @param {string[]} [only] */
function failing(only) {
  if (only && !only.length) return [];
  const r = spawnSync(TESTS[0], [...TESTS.slice(1), ...(only && !only.includes('?') ? only : [])], { encoding: 'utf8', maxBuffer: 1 << 29 }); if (!only) console.log(r.stdout + r.stderr);
  return r.status === 0 ? [] : ((/ Failed: (.+)\n*$/.exec(r.stdout || '') || [])[1] || '?').split(', ');
}
const FITS = 'they fit together';
function trial(/** @type {string} */ branch) {
  const name = (/** @type {string} */ c) => git('log', '-1', '--format=%h %s', c).slice(0, 120), main = () => { git('fetch', '-q', 'origin', 'main'); return git('rev-parse', 'origin/main'); };
  let on = main(), kept = git('rev-list', '--reverse', '--no-merges', on + '..' + branch).split('\n').filter(Boolean), sure = false; const of = kept.length;
  // what fails with these on main: whether they fit there and lay only what they may, and then every test, or only those that `only` names
  const fails = (/** @type {string[]} */ list, /** @type {string[]} */ only = undefined) => {
    git('checkout', '-q', '-f', '--detach', on); const was = tray(); let bad = [FITS];
    try { if (make(on, list) && laysOnly(was, tray(), heldNow)) bad = failing(only && only.filter(t => t !== FITS)); } catch (e) { /* a tray that no longer reads */ }
    console.log('\n' + (bad.length ? 'FAILS' : 'PASS') + ' on ' + on.slice(0, 8) + (only ? '' : ', every test') + ':' + (list.length ? '\n  ' + list.map(name).join('\n  ') : ' main itself') + (bad.length ? '\n  ' + bad.join(', ') : '') + '\n'); return bad; };
  for (let whole = 0, moved = 1; kept.length && whole < WHOLE; whole++) {
    const bad = fails(kept); sure = !bad.length;
    if (!sure) { kept = sift(kept, list => !fails(list, bad).length); continue; }
    const now = main(); if (now === on || moved++ >= ROUNDS) break; on = now; sure = false;      // (what passed on a main that has moved on is tried on the new one)
  }
  const state = sure ? 'success' : kept.length || fails([]).length ? 'error' : 'failure'; if (!sure) kept = [];
  console.log(state + ': ' + kept.length + ' of ' + of + ' pass every test'); return { state, on, kept: kept.join(' '), of };
}
module.exports = { make, sift, laysOnly, sumOf, trial };

if (require.main === module) {
  const [what, at, ...list] = process.argv.slice(2);
  if (what === 'make' && at) process.exit(make(at, list) ? 0 : 1);
  else if (what === 'try' && at) { const out = Object.entries(trial(at)).map(([k, v]) => k + '=' + v + '\n').join(''); if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out); else console.log(out); }
  else { console.error('node tools/trial.js try <branch> | make <commit of main> <commit...>'); process.exit(2); }
}
