#!/usr/bin/env node
// @ts-check
// https://mench.com/@3904955 Mench Tests
// All that is checked before a push, in one go: `npm test`. Every test of the repository, several at a time, and beside them that no text is written bare (tools/words.js) and that the type notes
// are right (`npm run types`). GitHub does the same after the push, and mails what fails to the owner: so what fails there and not here is a hole in this. What Mench is: https://mench.com/about
//
// A test is a file whose name ends in .test.js, wherever it lies (beside the code it tests: the root, apps/, page/,
// engine/, db/, tools/). Each runs in a process of its own, as `node <file>` would run it, and passes when it ends with
// no error. Nothing is listed by hand: a new test file is run from the day it is written. None of them needs a database; a few
// write on one too where MENCH_TEST_PG names a scratch database: each of those empties it first, so they run one after another. Name two, with a space
// between them, and two run at a time. Without one they are only tried in part, and the last line says so.
//
//   node tools/test.js              all of it
//   node tools/test.js apps/        only the tests whose path holds these words; 'the texts' and 'the types' name the two that are no file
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
  const began = Date.now(), failed = /** @type {string[]} */ ([]), writes = all.filter(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('MENCH_TEST_PG')), rest = all.filter(f => !writes.includes(f)), bases = (process.env.MENCH_TEST_PG || '').split(' ').filter(Boolean);
  const SAYS = /console\.log\([^\n]*passed/;                // what a test says last. One that waits for what never comes ends without a word, and with no error
  // one test, on the scratch database `base`, and what it says, whole, once it has ended; of what is no test, only where it failed
  const run = (/** @type {string} */ file, as = [process.execPath, file], base = bases[0]) => new Promise(done => { const said = /** @type {Buffer[]} */ ([]), test = as[1] === file, c = spawn(as[0], as.slice(1), { cwd: ROOT, env: base ? { ...process.env, MENCH_TEST_PG: base } : process.env }); for (const s of [c.stdout, c.stderr]) s.on('data', d => said.push(d));
    c.on('error', e => said.push(Buffer.from(e.message + '\n')));
    c.on('close', (status, signal) => { const all = Buffer.concat(said), early = test && status === 0 && SAYS.test(fs.readFileSync(path.join(ROOT, file), 'utf8')) && !/passed/.test(String(all)); if (test || status !== 0) process.stdout.write(all);
      if (status !== 0 || early) { failed.push(file); console.error('FAILED: ' + file + (early ? ' (ended before it said how many passed: something it waits for never comes)' : signal ? ' (stopped by ' + signal + ')' : ' (ended with ' + status + ')')); } done(0); }); });
  const lane = async (/** @type {string[]} */ list, base = bases[0]) => { for (let f; (f = list.shift());) await run(f, undefined, base); };
  const onADatabase = bases.length ? 0 : writes.length, more = Object.fromEntries(Object.entries({ 'the texts': [process.execPath, 'tools/words.js'], 'the types': [process.platform === 'win32' ? 'npm.cmd' : 'npm', 'run', '-s', 'types'] }).filter(([name]) => !only.length || only.includes(name)));
  if (!all.length && !Object.keys(more).length) { console.error('No test is named that way.'); process.exit(1); }
  Promise.all([...(bases.length ? bases : [undefined]).map(base => lane(writes, base)), ...Object.entries(more).map(x => run(...x)), ...Array.from({ length: os.availableParallelism() * 2 }, () => lane(rest))]).then(() => {
    const bad = failed.filter(f => f in more), n = all.length - failed.length + bad.length;
    if (onADatabase) console.log('\nNOT WHOLE: ' + onADatabase + ' of these write on a database too, and had none. Name a scratch one in MENCH_TEST_PG before you push: GitHub does.');
    console.log('\n' + n + ' of ' + all.length + ' test files passed in ' + Math.round((Date.now() - began) / 1000) + ' s' + (only.length || bad.length ? '' : ', and the texts and the types are right') + (failed.length ? '. Failed: ' + failed.join(', ') : ''));
    process.exit(failed.length ? 1 : 0);
  });
}
module.exports = { tests };
