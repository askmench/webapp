// Brings a branch begun before notes became intents and sources entities onto today's main, with nothing but its own work in it.
//
//   git fetch origin main intents-for-branches
//   git rebase aa306ed                     the last commit before the change: your own work stands on it, in the older words
//   mkdir -p /tmp/intents && git archive origin/intents-for-branches | tar -x -C /tmp/intents
//   node /tmp/intents/tointents.js         run in the repository, with everything committed and `npm install` done
//
// It says the last commit before the change in the new words, says your branch in them too, and what is different between the two is your own
// work. That is one commit on today's main, on a new branch named as yours with -intents behind it. Your own branch is left as it is.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const BASE = process.env.BASE || 'aa306ed', repo = process.cwd(), here = __dirname;
const git = (args, at = repo, more = {}) => execFileSync('git', args, { cwd: at, encoding: 'utf8', maxBuffer: 1 << 28, ...more }).trim();
const stop = t => { console.error(t); process.exit(1); };
if (git(['status', '--porcelain'])) stop('Commit what is changed first.');
try { git(['merge-base', '--is-ancestor', BASE, 'HEAD']); } catch (e) { stop('Your branch does not stand on ' + BASE + ' yet: git rebase ' + BASE); }
const acorn = path.join(repo, 'node_modules', 'acorn'); if (!fs.existsSync(acorn)) stop('npm install first.');
const name = git(['rev-parse', '--abbrev-ref', 'HEAD']), tip = git(['rev-parse', 'HEAD']), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'intents-'));
// one state of the repository in the new words: the names by what they stand for, the texts and comments word by word, the two files that have a new name
const said = (commit, as) => { const from = path.join(tmp, as + '-was'), to = path.join(tmp, as); for (const d of [from, to]) { fs.mkdirSync(d); execFileSync('bash', ['-c', 'git -C "$1" archive "$2" | tar -x -C "$3"', '-', repo, commit, d]); fs.symlinkSync(path.join(repo, 'node_modules'), path.join(d, 'node_modules')); }
  git(['init', '-q', '.'], from); fs.writeFileSync(path.join(from, '.git/info/exclude'), 'node_modules\n'); git(['add', '-A'], from);
  const env = { ...process.env, ROOT: from, OUT: to, ACORN: acorn };
  for (const f of ['convert.js', 'other.js']) execFileSync('node', [path.join(here, f)], { env, stdio: ['ignore', 'ignore', 'inherit'], maxBuffer: 1 << 28 });
  const moved = [['page/posts.js', 'page/intents.js'], ['sources.js', 'entities.js']]; for (const [a, b] of moved) if (fs.existsSync(path.join(to, a))) fs.renameSync(path.join(to, a), path.join(to, b));
  (function each(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.name === 'node_modules' || e.name === '.git') continue; if (e.isDirectory()) { each(f); continue; } if (!/\.(js|md|json|ts)$/.test(f)) continue; const s = fs.readFileSync(f, 'utf8');
    const t = s.replace(/(require\('\.\.?\/)(entities|sources)'\)/g, "$1entities')").replace(/page\/posts\.js/g, 'page/intents.js').replace(/(^|[^A-Za-z/.])(\.\.\/|\.\/)?sources\.js/gm, '$1$2entities.js').replace(/"posts\.js"/g, '"intents.js"'); if (t !== s) fs.writeFileSync(f, t); } })(to);
  try { execFileSync('node', ['tools/words.js', '--fix'], { cwd: to, stdio: 'ignore', maxBuffer: 1 << 28 }); } catch (e) { /* a text it cannot place is said by the tool afterwards */ }
  fs.unlinkSync(path.join(to, 'node_modules')); return to; };
console.log('Saying ' + BASE + ' in the new words…'); const base = said(BASE, 'base');
console.log('Saying ' + name + ' in the new words…'); const mine = said(tip, 'mine');
// both as commits of this repository, made in an index of their own
const tree = dir => { const index = path.join(tmp, 'index-' + path.basename(dir)), env = { ...process.env, GIT_INDEX_FILE: index }; git(['--work-tree=' + dir, 'add', '-A', '-f', '.'], dir, { env: { ...env, GIT_DIR: git(['rev-parse', '--absolute-git-dir']) } }); return git(['write-tree'], repo, { env }); };
const who = ['-c', 'user.name=' + (git(['log', '-1', '--format=%an', tip]) || 'Claude'), '-c', 'user.email=' + (git(['log', '-1', '--format=%ae', tip]) || 'noreply@anthropic.com')];
const words = git(['log', '--reverse', '--format=%B', BASE + '..' + tip]) || 'My own work, in the new words';
const a = git([...who, 'commit-tree', tree(base), '-m', BASE + ' in the new words']), b = git([...who, 'commit-tree', tree(mine), '-p', a, '-m', words]);
const own = git(['diff', '--shortstat', a, b]); if (!own) stop('Your branch holds nothing that main does not.');
git(['checkout', '-q', '-b', name + '-intents', 'origin/main']);
try { git([...who, 'cherry-pick', b], repo, { stdio: ['ignore', 'pipe', 'pipe'] }); console.log('Done:' + ' ' + own + ', on the branch ' + name + '-intents. Now: npm test && node tools/words.js && npm run types'); }
catch (e) { console.log('Your work is on the branch ' + name + '-intents (' + own + '), and these files need you to choose:\n' + git(['diff', '--name-only', '--diff-filter=U']) + '\nThen: git add -A && git cherry-pick --continue, and npm test && node tools/words.js && npm run types'); }
fs.rmSync(tmp, { recursive: true, force: true });
