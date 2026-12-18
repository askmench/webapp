#!/usr/bin/env node
// An app's files follow its id. An app's own files are named by the id of its user on mench.com (apps/README.md). When
// that user is merged into another one (merge.js), the app is that other user from then on, with its id, so its files,
// and every place the code names the old number, take the new one (Shervin, 18 December 2026, 5:33 am: "If they're going
// to be merged into a different user, that means they're going to adopt their ID, so those files need to be renamed using
// the script. Make sure that's possible so that nothing breaks when renames include things such as apps that are
// referenced in hard-coded numbers"). The server says at its start which files are still under an old id:
// "[apps] the files apps/<was>.* are an app that was merged into user <now>: run  node tools/appid.js <was> <now>".
//
//   node tools/appid.js 7704290 42496 --dry    what it would do: the files it renames and the lines it changes
//   node tools/appid.js 7704290 42496          does it; then npm test, commit and push
//
// It renames apps/<was>.* to apps/<now>.* (with git mv where the folder is a git checkout, so each file keeps its history),
// writes <now> for every whole <was> in the repository's code, notes and lists (page/order.json, apps/README.md, the
// tests' stand-ins, the comments), and puts the app's line of apps/README.md where its new number belongs. It refuses when
// a file of apps/ already carries the new id. It reads nothing from the ledger: which id became which is said by the server.
// What Mench is, in full: https://mench.com/about
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const TEXT = /\.(js|json|md|css|html|sql|yml|yaml|txt)$/i;
const SKIP = new Set(['node_modules', '.git', 'genie']);       // what is not this repository's own code (genie/ has a package of its own)
const OWN = new Set([path.join('tools', 'appid.js'), path.join('tools', 'appid.test.js')]);      // this script and its test: their numbers are examples

// Every text file of the repository that could name the number: [relative paths]
function files(dir = ROOT, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.') && e.name !== '.github') continue;
    const at = path.join(dir, e.name);
    if (e.isDirectory()) files(at, out); else if (TEXT.test(e.name) && fs.statSync(at).size < 8 * 1024 * 1024 && !OWN.has(path.relative(ROOT, at))) out.push(path.relative(ROOT, at));
  }
  return out;
}
// The same text with every whole number `was` written as `now`: { text, count }
function swap(text, was, now) {
  let count = 0;
  const out = text.replace(new RegExp('(?<![0-9])' + was + '(?![0-9])', 'g'), () => { count++; return now; });
  return { text: out, count };
}
// apps/README.md with its rows of numbered apps in the order of their numbers, the rest as it was
function sortIndex(text) {
  const lines = text.split('\n'), row = l => /^\| (\d+) \|/.exec(l);
  let i = 0;
  while (i < lines.length) {
    if (!row(lines[i])) { i++; continue; }
    let j = i; while (j < lines.length && row(lines[j])) j++;
    const block = lines.slice(i, j).sort((a, b) => Number(row(a)[1]) - Number(row(b)[1]));
    lines.splice(i, j - i, ...block); i = j;
  }
  return lines.join('\n');
}
function plan(was, now) {
  if (!/^\d{1,15}$/.test(was) || !/^\d{1,15}$/.test(now) || was === now) throw new Error('give two different ids: node tools/appid.js <the old id> <the new id>');
  const apps = fs.readdirSync(path.join(ROOT, 'apps')), mine = apps.filter(f => f.startsWith(was + '.')), taken = apps.filter(f => f.startsWith(now + '.'));
  if (!mine.length) throw new Error('no file of apps/ carries the id ' + was);
  if (taken.length) throw new Error('apps/ already has files under ' + now + ' (' + taken.join(', ') + '): two apps in one user are not joined by this script');
  const renames = mine.map(f => ['apps/' + f, 'apps/' + now + f.slice(was.length)]);
  const edits = [];
  for (const f of files()) { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'), s = swap(t, was, now); if (s.count) edits.push({ file: f, count: s.count }); }
  return { renames, edits };
}
function run(was, now, dry) {
  const p = plan(was, now);
  console.log((dry ? 'Would rename' : 'Renaming') + ' ' + p.renames.length + ' files:\n' + p.renames.map(([a, b]) => '  ' + a + ' -> ' + b).join('\n'));
  console.log((dry ? 'Would write' : 'Writing') + ' ' + now + ' for ' + was + ' in ' + p.edits.length + ' files:\n' + p.edits.map(e => '  ' + e.file + ' (' + e.count + ')').join('\n'));
  if (dry) return p;
  const git = fs.existsSync(path.join(ROOT, '.git'));
  for (const [a, b] of p.renames) {
    if (git) execFileSync('git', ['mv', a, b], { cwd: ROOT, stdio: 'inherit' }); else fs.renameSync(path.join(ROOT, a), path.join(ROOT, b));
  }
  for (const e of p.edits) {
    const f = e.file.replace(new RegExp('^apps/' + was + '\\.'), 'apps/' + now + '.'), at = path.join(ROOT, fs.existsSync(path.join(ROOT, f)) ? f : e.file);
    let t = swap(fs.readFileSync(at, 'utf8'), was, now).text;
    if (path.relative(ROOT, at) === path.join('apps', 'README.md')) t = sortIndex(t);
    fs.writeFileSync(at, t);
  }
  console.log('Done. Now: npm test, then commit ("app ' + was + ' is user ' + now + ' since its merge: its files follow"), fetch, rebase and push.');
  return p;
}
module.exports = { swap, sortIndex, plan, run };
if (require.main === module) {
  const [was, now, flag] = process.argv.slice(2);
  try { run(String(was || ''), String(now || ''), flag === '--dry'); } catch (e) { console.error(e.message); process.exit(1); }
}
