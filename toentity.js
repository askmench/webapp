// creator and type of the three active tables get the prefix entity_, wherever a text says of which table the column is: creator → entity_creator, type → entity_type.
// What Mench is, in full: https://mench.com/about
//
//   node toentity.js <the folder of the repository>        says how many places it changed. Run twice, it changes nothing the second time
//
// A column that is a result by itself keeps the name the code reads (`l.entity_type AS type`). In mench.links(q, { type, … }) the names of the columns are changed as well.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(process.argv[2] || '.'); process.env.ACORN = process.env.ACORN || path.join(root, 'node_modules', 'acorn');
const { analyse } = require('./find');
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => /\.js$/.test(f) && !/^(extension|web|engine)\/|(^|\/)(rename(\.test)?|tocolumns|toentity|onmain|find|read|helpers|toactive)\.js$/.test(f) && fs.existsSync(path.join(root, f)));
const OF = new Set(['active_links', 'active_entities', 'active_intents']), COL = new Set(['type', 'creator']);
// (a piece of a question whose tables stand where it is put: every name in it is of an active table, but for these, read by hand. "file": the names that are not)
const NOT = JSON.parse(fs.readFileSync(path.join(__dirname, 'not.json'), 'utf8'));
let places = 0, n = 0; const say = process.env.SAY, left = [];
for (const f of files) {
  const at = path.join(root, f), src = fs.readFileSync(at, 'utf8'); if (!/\b(type|creator)\b/.test(src)) continue;
  const r = analyse(src, f); if (r.cannot) { console.log('left as it is, it could not be read: ' + f + ' (' + r.cannot + ')'); continue; }
  const cuts = [], not = (NOT[f] || '').split(' ');
  for (const p of r.places) {
    if (!COL.has(p.col)) continue; let of = p.table;
    if ((!of || of === 'none') && (p.kind === 'named' || p.kind === 'hole') && !(p.how === 'text' && p.kind === 'named' && p.alias.length > 3)) { if (not.includes(p.alias) || not.includes('*')) { left.push(f + ':' + p.line + ' ' + p.alias + '.' + p.col); continue; } of = 'active_links'; if (p.kind === 'named' || p.kind === 'hole') p.loose = true; }
    if (!OF.has(of)) continue;
    cuts.push([p.at, p.end, 'entity_' + p.col + (p.out && p.named && !p.cast ? ' AS ' + p.col : ''), p]);
  }
  for (const k of r.keys) if (OF.has(k.table) && ['key', 'with'].includes(k.what)) { const col = k.key.slice(k.key.lastIndexOf('.') + 1); if (!COL.has(col)) continue; const own = k.key.slice(0, k.key.length - col.length), q = k.literal || k.what === 'with' ? src[k.at] : ''; cuts.push([k.at, k.end, q + own + 'entity_' + col + q + (k.short ? ': ' + col : ''), k]); }
  if (!cuts.length) continue; cuts.sort((a, b) => a[0] - b[0]); let out = '', from = 0; for (const [s, e, to] of cuts) { if (s < from) continue; out += src.slice(from, s) + to; from = e; places++; } out += src.slice(from);
  fs.writeFileSync(at, out); n++; if (say) console.log(f + ' ' + cuts.length);
}
if (say) console.log('left, by hand:\n' + left.join('\n'));
console.log(places + ' places in ' + n + ' files say these columns of the active tables by their names of today');
