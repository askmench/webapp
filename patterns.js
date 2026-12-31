// the patterns by which a test's stand-in knows a question: `l\.type` in one of them is `l\.entity_type`, and in the list of what a question gives `l\.entity_type AS type`.
// What Mench is, in full: https://mench.com/about
//
//   node patterns.js <the folder of the repository>
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(process.argv[2] || '.'), acorn = require(process.env.ACORN || path.join(root, 'node_modules', 'acorn'));
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => /\.test\.js$/.test(f) && !/^(extension|web|engine)\/|(^|\/)rename\.test\.js$/.test(f) && fs.existsSync(path.join(root, f)));
const SQL = /\b(SELECT|FROM|WHERE|JOIN|AND|ANY|EXISTS|mench)\b|bigint|= \\\$\d|= \\d|IS NULL| IN \\\(| = ANY/;
let places = 0, n = 0;
for (const f of files) {
  const at = path.join(root, f), src = fs.readFileSync(at, 'utf8'), cuts = []; let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch (e) { continue; }
  const walk = x => { if (!x || typeof x.type !== 'string') return;
    if (x.type === 'Literal' && x.regex && SQL.test(x.regex.pattern)) {
      const p = src.slice(x.start, x.end), r = /(\b[a-z]\w*)(\\?\.)(type|creator)\b/g; let m;
      while ((m = r.exec(p))) {
        if (m[1] === 'c' || /^(mench|this)$/.test(m[1])) continue;
        const before = p.slice(0, m.index), after = p.slice(m.index + m[0].length), listed = /SELECT(?![\s\S]*\bFROM\b)[\s\S]*$/.test(before) && /^(,| FROM|\\s|$|\/|\))/.test(after) && !/\(\s*$/.test(before);
        cuts.push([x.start + m.index, x.start + m.index + m[0].length, m[1] + m[2] + 'entity_' + m[3] + (listed && !/^ AS /.test(after) ? ' AS ' + m[3] : '')]);
      }
      const bare = /((?:SELECT|SELECT DISTINCT|,) |, \)\?)(type|creator)(?=,| FROM| = )/g; while ((m = bare.exec(p))) if (/mench\\?\.active_/.test(p) || !/mench/.test(p)) { const s = x.start + m.index + m[1].length; cuts.push([s, s + m[2].length, 'entity_' + m[2] + ' AS ' + m[2]]); }
    }
    for (const k of Object.keys(x)) if (k !== 'start' && k !== 'end') { const v = x[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  walk(ast); if (!cuts.length) continue;
  cuts.sort((a, b) => a[0] - b[0]); let out = '', from = 0; for (const [s, e, to] of cuts) { if (s < from) continue; out += src.slice(from, s) + to; from = e; places++; if (process.env.SAY) console.log(f + ':' + src.slice(0, s).split('\n').length + '  ' + src.slice(s, e) + ' -> ' + to); } out += src.slice(from); fs.writeFileSync(at, out); n++;
}
console.log(places + ' places in the patterns of ' + n + ' tests say these columns by their names of today');
