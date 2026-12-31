// The four columns of mench.interactions that name an entity get the prefix entity_, wherever a text says for sure that the column is of that table:
// domain → entity_domain, creator → entity_creator, type → entity_type, app → entity_app. What Mench is, in full: https://mench.com/about
//
//   node tocolumns.js <the folder of the repository>        says how many places it changed. Run twice, it changes nothing the second time
//
// It reads each question by its tables: `c.type` is changed where c is mench.interactions, and left where c is anything else. A column that is a result by itself keeps
// the name the code reads (`c.entity_type AS type`). In mench.interactions(q, { type, … }) the names of the columns are changed as well.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(process.argv[2] || '.'); process.env.ACORN = process.env.ACORN || path.join(root, 'node_modules', 'acorn');
const { analyse } = require('./find');
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => /\.js$/.test(f) && !/^(extension|web|engine)\/|(^|\/)(rename(\.test)?|tocolumns|onmain|find|read|helpers|toactive)\.js$/.test(f) && fs.existsSync(path.join(root, f)));
// (a piece of a question, whose tables stand where it is put: read by hand, file by file)
const KNOWN = { 'apps/3445693.js': 'c', 'apps/3541686.actions.js': 'c v w', 'apps/3541686.own.js': 'c', 'apps/3897375.log.js': 'c', 'apps/4341.pulse.test.js': 'c', 'apps/5705313.js': 'b', 'apps/7880109.js': 'c', 'born.test.js': 'bc' };
let places = 0, n = 0; const say = process.env.SAY;
for (const f of files) {
  const at = path.join(root, f), src = fs.readFileSync(at, 'utf8'); if (!/interactions/.test(src) || !/\b(type|creator|domain|app)\b/.test(src)) continue;
  const r = analyse(src, f); if (r.cannot) { console.log('left as it is, it could not be read: ' + f + ' (' + r.cannot + ')'); continue; }
  for (const p of r.places) if (!p.table && p.kind === 'named' && ((KNOWN[f] || '').split(' ').includes(p.alias))) { p.table = 'interactions'; p.out = false; }
  const cuts = [];
  for (const p of r.places) if (p.table === 'interactions') cuts.push([p.at, p.end, 'entity_' + p.col + (p.out && p.named && !p.cast ? ' AS ' + p.col : ''), p]);
  for (const k of r.keys) if (k.table === 'interactions' && ['key', 'with'].includes(k.what)) { const col = k.key.slice(k.key.lastIndexOf('.') + 1), own = k.key.slice(0, k.key.length - col.length), q = k.literal || k.what === 'with' ? src[k.at] : ''; cuts.push([k.at, k.end, q + own + 'entity_' + col + q + (k.short ? ': ' + col : ''), k]); }
  if (!cuts.length) continue; cuts.sort((a, b) => a[0] - b[0]); let out = '', from = 0; for (const [s, e, to] of cuts) { if (s < from) continue; out += src.slice(from, s) + to; from = e; places++; } out += src.slice(from);
  fs.writeFileSync(at, out); n++; if (say) console.log(f + ' ' + cuts.length);
}
console.log(places + ' places in ' + n + ' files say these columns of the interactions by their names of today');
