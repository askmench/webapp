// Brings a branch begun before a column that names an entity began with entity_, in the interactions (30 December 2026) and in the three tables of what is active (31 December), onto today's
// main, with nothing but its own work in it. What Mench is, in full: https://mench.com/about
//
//   git fetch origin main '+refs/heads/entity-columns-for-branches:refs/remotes/origin/entity-columns-for-branches'
//   mkdir -p /tmp/columns && git archive origin/entity-columns-for-branches | tar -x -C /tmp/columns
//   node /tmp/columns/onmain.js             run in the repository, with everything committed and `npm install` done
//
// It says the commit your branch began at in the new names, says your branch in them too, and what is different between the two is your own work. That is one commit on
// today's main, on a new branch named as yours with -now behind it. Your own branch is left as it is.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const repo = process.cwd(), git = (args, at = repo, more = {}) => execFileSync('git', args, { cwd: at, encoding: 'utf8', maxBuffer: 1 << 28, ...more }).trim(), stop = t => { console.error(t); process.exit(1); };
if (git(['status', '--porcelain'])) stop('Commit what is changed first.');
const acorn = path.join(repo, 'node_modules', 'acorn'); if (!fs.existsSync(acorn)) stop('npm install first.');
const MAIN = process.env.MAIN || 'origin/main', base = git(['merge-base', 'HEAD', MAIN]), tip = git(['rev-parse', 'HEAD']), name = git(['rev-parse', '--abbrev-ref', 'HEAD']).replace(/^HEAD$/, 'mine');
if (base === tip) stop('Your branch holds nothing that main does not.');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'columns-'));
// one state of the repository with the tables and the columns by their names of today
const said = (commit, as) => { const to = path.join(tmp, as); fs.mkdirSync(to); execFileSync('bash', ['-c', 'git -C "$1" archive "$2" | tar -x -C "$3"', '-', repo, commit, to]); git(['init', '-q', '.'], to);
  for (const f of ['toactive.js', 'tocolumns.js', 'toentity.js', 'patterns.js', 'lists.js']) execFileSync('node', [path.join(__dirname, f), to, ...(f === 'lists.js' ? ['--write'] : [])], { env: { ...process.env, ACORN: acorn }, stdio: ['ignore', 'ignore', 'inherit'] }); fs.rmSync(path.join(to, '.git'), { recursive: true }); return to; };
// each as a commit of this repository, made in an index of its own
const tree = dir => { const env = { ...process.env, GIT_INDEX_FILE: path.join(tmp, 'index-' + path.basename(dir)), GIT_DIR: git(['rev-parse', '--absolute-git-dir']), GIT_WORK_TREE: dir }; git(['add', '-A', '-f', '.'], dir, { env }); return git(['write-tree'], dir, { env }); };
const who = ['-c', 'user.name=' + (git(['log', '-1', '--format=%an', tip]) || 'Claude'), '-c', 'user.email=' + (git(['log', '-1', '--format=%ae', tip]) || 'noreply@anthropic.com')];
console.log('Saying ' + base.slice(0, 8) + ' and ' + name + ' in the names of today…');
const a = git([...who, 'commit-tree', tree(said(base, 'base')), '-m', base + ' in the names of today']), b = git([...who, 'commit-tree', tree(said(tip, 'mine')), '-p', a, '-m', git(['log', '--reverse', '--format=%B', base + '..' + tip]) || 'My own work']);
fs.rmSync(tmp, { recursive: true, force: true }); const own = git(['diff', '--shortstat', a, b]); if (!own) stop('Your branch holds nothing that main does not.');
git(['checkout', '-q', '-b', name + '-now', MAIN]);
try { git([...who, 'cherry-pick', b], repo, { stdio: ['ignore', 'pipe', 'pipe'] }); console.log('Done: ' + own + ', on the branch ' + name + '-now. Now: npm test, and push.'); }
catch (e) { console.log('Your work is on the branch ' + name + '-now (' + own + '), and these files need you to choose:\n' + git(['diff', '--name-only', '--diff-filter=U']) + '\nThen: git add -A && git cherry-pick --continue, and npm test.'); }
