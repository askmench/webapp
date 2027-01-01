#!/usr/bin/env node
// @ts-check
// https://mench.com/@3904955 Mench Tests
// What GitHub's checks say of a push, waited for: `npm run pushed`, right after every push. What Mench is, in full: https://mench.com/about
//
// Every push to main is checked there twice (.github/workflows): by all the tests, on a database of their own, in about five minutes, and then by the proof, on a new Mench (tools/proof.js).
// The proof begins once mench.com runs the push, which goes live with what others pushed, within a quarter of an hour (live.yml). One that fails is mailed to the owner, and so is every push
// after it, whoever made it and whatever it changed, until the fault is mended. So whoever pushed waits here for both, and mends what failed before anything else.
//
//   node tools/pushed.js              the newest commit of main
//   node tools/pushed.js <commit>     another one
//
// GitHub is asked through its own program, gh.
'use strict';
const { execFile, execFileSync } = require('child_process'), { REPO } = require('../apps/6287.code');
const gh = (/** @type {string} */ at, /** @type {string[]} */ ...more) => new Promise((done, fail) => execFile('gh', ['api', 'repos/' + REPO.split('/').slice(-2).join('/') + '/' + at, ...more], { maxBuffer: 1 << 28 }, (e, out) => (e ? fail(e) : done(out))));

/** The lines of a log that say why it failed: each fault with what stands under it, and else what GitHub itself says @param {string} log */
function why(log) {
  const lines = log.split('\n').map(l => l.replace(/^\d{4}-\S+Z /, '').trimEnd()), out = /** @type {string[]} */ ([]);
  lines.forEach((l, i) => { if (/^(FAILED: |NOT {2}|.*\berror TS\d+: )/.test(l)) out.push(l, ...lines.slice(i + 1, i + 4).filter(x => /^\s+\S/.test(x))); });
  return (out.length ? out : lines.filter(l => /^##\[error\]/.test(l))).slice(0, 40).map(l => l.slice(0, 400));
}

const LATER = '. It goes live with what others push, within a quarter of an hour (AGENTS.md, Pushing), and the proof waits for that';
/** Waits for both checks of a commit, and gives what failed: [] where nothing did. `ask`: a page of GitHub's API of this repository, as text
 * @param {string} sha @param {{ ask?: (at: string) => Promise<any>, say?: (line: string) => void, sleep?: () => Promise<any>, tries?: number }} [how] */
async function pushed(sha, { ask = gh, say = console.log, sleep = () => new Promise(r => setTimeout(r, 10000)), tries = 360 } = {}) {
  const get = async (/** @type {string} */ at) => JSON.parse(await ask(at)), failed = /** @type {string[]} */ ([]); let since = '';
  // the proof is asked for as the tests of a push have passed, and GitHub does not say of which push: it is the first one since. It waits until the push is live, and tries the site as it is then
  for (const [name, at] of [['tests', 'runs?head_sha=' + sha], ['proof', 'runs?branch=main']]) {
    let run; for (let i = 0; !(run && run.status === 'completed'); i++) {
      if (i) { if (i > tries) throw new Error('GitHub is not done with the ' + name + ' yet: ' + REPO + '/actions'); await sleep(); }
      run = (await get('actions/workflows/' + name + '.yml/' + at + '&per_page=30')).workflow_runs.filter((/** @type {any} */ r) => r.created_at >= since && !['cancelled', 'skipped'].includes(r.conclusion)).pop();      // (one that waited is cancelled where another push came, and skipped where the tests of another failed: the next tries the site with both)
    }
    const jobs = (await get('actions/runs/' + run.id + '/jobs')).jobs; since = jobs.map((/** @type {any} */ j) => j.completed_at).sort().pop() || '';
    if (run.conclusion === 'success') { say('ok   ' + name + (name === 'tests' ? LATER : '')); continue; }
    const job = jobs.find((/** @type {any} */ j) => j.conclusion === 'failure'), said = job ? why(await ask('actions/jobs/' + job.id + '/logs')) : [];
    failed.push(name); say('NOT  ' + name + ' (' + run.conclusion + '): ' + run.html_url); for (const l of said) say('     ' + l);
    if (name === 'tests') break;      // (no proof begins then)
  }
  return failed;
}
module.exports = { pushed, why, gh, LATER };

if (require.main === module) (async () => {
  const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim(); if (!process.argv[2]) git('fetch', '-q', 'origin', 'main');
  const sha = git('rev-parse', process.argv[2] || 'origin/main'); console.log(git('log', '-1', '--format=%h %s', sha)); const failed = await pushed(sha);
  console.log(failed.length ? 'Mend this before anything else: every push fails until then, and each is mailed to the owner.' : 'GitHub found nothing wrong.'); process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(2); });
