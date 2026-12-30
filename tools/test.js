#!/usr/bin/env node
// @ts-check
// https://mench.com/@3904955 Test Cases
// Every test of the repository, several at a time: `npm test`.
//
// A test is a file whose name ends in .test.js, wherever it lies (beside the code it tests: the root, apps/, page/,
// engine/, db/, tools/). Each runs in a process of its own, as `node <file>` would run it, and passes when it ends with
// no error. Nothing is listed by hand: a new test file is run from the day it is written. None of them needs a database; a few
// write on one too where MENCH_TEST_PG names a scratch database: each of those empties it first, so they run one after another.
//
//   node tools/test.js              every test
//   node tools/test.js apps/        only the tests whose path holds these words
//   node tools/test.js --list       their names, and nothing run
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');

// Every test file under a folder, by name; what is installed and Git's own folder are not looked into.
function tests(dir = ROOT) {
  const out = [];
  for (const f of fs.readdirSync(dir).sort()) {
    if (dir === ROOT && /^(node_modules|\.git|coverage)$/.test(f)) continue;
    const p = path.join(dir, f), st = fs.statSync(p);
    if (st.isDirectory()) out.push(...tests(p)); else if (/\.test\.js$/.test(f)) out.push(path.relative(ROOT, p).split(path.sep).join('/'));
  }
  return out;
}

if (require.main === module) {
  const args = process.argv.slice(2), only = args.filter(a => !a.startsWith('--')), all = tests().filter(f => !only.length || only.some(w => f.includes(w)));
  if (args.includes('--list')) { console.log(all.join('\n')); process.exit(0); }
  if (!all.length) { console.error('No test is named that way.'); process.exit(1); }
  const began = Date.now(), failed = /** @type {string[]} */ ([]), writes = all.filter(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('MENCH_TEST_PG')), rest = all.filter(f => !writes.includes(f));
  // one test, and what it says, whole, once it has ended
  const run = (/** @type {string} */ file) => new Promise(done => { const said = /** @type {Buffer[]} */ ([]), c = spawn(process.execPath, [file], { cwd: ROOT }); for (const s of [c.stdout, c.stderr]) s.on('data', d => said.push(d));
    c.on('close', (status, signal) => { process.stdout.write(Buffer.concat(said)); if (status !== 0) { failed.push(file); console.error('FAILED: ' + file + (signal ? ' (stopped by ' + signal + ')' : ' (ended with ' + status + ')')); } done(0); }); });
  const lane = async (/** @type {string[]} */ list) => { for (let f; (f = list.shift());) await run(f); };
  Promise.all([lane(writes), ...Array.from({ length: os.availableParallelism() * 2 }, () => lane(rest))]).then(() => {
    console.log('\n' + (all.length - failed.length) + ' of ' + all.length + ' test files passed in ' + Math.round((Date.now() - began) / 1000) + ' s' + (failed.length ? '. Failed: ' + failed.join(', ') : ''));
    process.exit(failed.length ? 1 : 0);
  });
}
module.exports = { tests };
