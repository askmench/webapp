// A team, and what older code calls a project or a workspace, is a space: in the site's sentences, in the code, in its comments
// and its documents. Run in a copy of the repository: node tospaces.js [root]. It can be run again: what says space stays.
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.'), quiet = process.argv.includes('--quiet');
const T = require('./table.js');

/* ---------- one word ---------- */
const plain = t => t.replace(/Workspaces|Projects|Teams/g, 'Spaces').replace(/Workspace|Project|Team/g, 'Space').replace(/WORKSPACES|PROJECTS|TEAMS/g, 'SPACES').replace(/WORKSPACE|PROJECT|TEAM/g, 'SPACE')
  .replace(/workspaces|projects|teams/g, 'spaces').replace(/workspace|project|(?<!s)team/g, 'space').replace(/Subspace/g, 'SubSpace');
const WORD = /[A-Za-z0-9_$]+/g, HAS = /team|project|workspace/i;
// the words in a sentence people read: "subteam" is "subspace"
const said = t => t.replace(/\b(sub)?(teams?|projects?|workspaces?)\b/gi, w => plain(w).replace(/SubSpace/, w[0] === 'S' ? 'Subspace' : 'subspace'));

/* ---------- a sentence of the site ---------- */
function sentence(t) {
  for (const [a, b] of T.sentences) if (typeof a === 'string' ? a === t : a.test(t)) return typeof b === 'function' ? b(t) : b === null ? t : b;
  return said(t);
}

/* ---------- a file ---------- */
const words = require(path.join(root, 'words.js'));
const CALL = /\b(Tx|Hx|Mx|Sx)\('([A-Za-z0-9]*)', ("(?:[^"\\\n]|\\.)*")/g;
const pairs = new Map(), missed = [];
function convert(file, src) {
  const kept = [], hold = s => { kept.push(s); return '\u0001' + (kept.length - 1) + '\u0002'; };
  let out = src;
  for (const [a, b] of T.everywhere || []) out = out.split(a).join(b);
  // 1. what a person has to decide, file by file: [what it says, what it says from then on] (⟦…⟧ stays as it is written)
  for (const [a, b, n] of T.edits[file] || []) {
    const parts = typeof a === 'string' ? out.split(a) : null, hits = parts ? parts.length - 1 : [...out.matchAll(a.global ? a : new RegExp(a.source, a.flags + 'g'))].length;
    if (!hits || (n && hits !== n)) { const there = typeof b === 'string' && out.includes(b.replace(/⟦|⟧/g, '')); if (!there) missed.push(file + ': ' + (n || 1) + ' expected, ' + hits + ' found: ' + String(a).slice(0, 110)); }
    out = parts ? parts.join(b) : out.replace(a, b);
  }
  out = out.replace(/⟦([^⟧]*)⟧/g, (all, s) => hold(s));
  // 2. the sentences, each by the table, with the handle its words make
  out = out.replace(CALL, (all, fn, handle, text) => { let t; try { t = JSON.parse(text); } catch (e) { return all; } if (!HAS.test(t) && !HAS.test(handle)) return all; const to = sentence(t); if (to !== t) pairs.set(t, to); return hold(fn + "('" + words.handleOf(to) + "', " + (to === t ? text : JSON.stringify(to))); });
  // 3. what is another company's word, a person's own words, or the handle a source was born with
  for (const re of [...(T.keep[file] || []), ...T.keepAll]) out = out.replace(re, s => hold(s));
  // 4. a handle said in words (@Handle) is the one the source has today
  out = out.replace(/@([A-Za-z0-9]+)/g, (all, h) => T.handles[h] ? hold('@' + T.handles[h]) : all);
  if (T.groups) out = out.replace(T.groups, (all, t, s) => (t === 'T' ? 'Space' : 'space') + s);
  // 5. everything else, word by word
  const short = { ...T.short, ...((T.shortIn || {})[file] || {}) };
  out = out.replace(WORD, w => Object.hasOwn(short, w) ? short[w] : /^pmspj/.test(w) ? w.replace('pmspj', 'pmssp') : !HAS.test(w) || T.births.has(w) || T.stay.test(w) ? w : plain(w));
  let was; do { was = out; out = out.replace(/\u0001(\d+)\u0002/g, (all, i) => kept[i]); } while (out !== was);
  return out;
}

const files = execSync('git ls-files -co --exclude-standard', { cwd: root }).toString().trim().split('\n').filter(f => /\.(js|css|html|sql|ts|json|md)$/.test(f) && !T.skip.test(f) && fs.existsSync(path.join(root, f)));
let changed = 0;
for (const f of files) { const p = path.join(root, f), src = fs.readFileSync(p, 'utf8'); if (!HAS.test(src) && !/proj|pmspj/i.test(src)) continue; const out = convert(f, src); if (out !== src) { fs.writeFileSync(p, out); changed++; } }
for (const [a, b] of T.moves) { const from = path.join(root, a), to = path.join(root, b); if (fs.existsSync(from)) { execSync(`git mv ${JSON.stringify(a)} ${JSON.stringify(b)} 2>/dev/null || mv ${JSON.stringify(a)} ${JSON.stringify(b)}`, { cwd: root }); } }
fs.writeFileSync(path.join(__dirname, 'said.json'), JSON.stringify([...pairs], null, 1));
if (!quiet) { console.log(changed + ' files changed, ' + pairs.size + ' sentences'); for (const m of missed) console.log('MISSED ' + m); }
