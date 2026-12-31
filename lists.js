// the lists of columns that stand in a text of their own (a card, a row): a result by itself keeps the name the code reads, `p.entity_creator AS creator`
//   node lists.js <the folder> [--write]
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(process.argv[2] || '.'), write = process.argv.includes('--write'), acorn = require(process.env.ACORN || path.join(root, 'node_modules', 'acorn'));
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => /\.js$/.test(f) && !/^(extension|web|engine)\/|(^|\/)rename(\.test)?\.js$/.test(f) && fs.existsSync(path.join(root, f)));
let places = 0;
for (const f of files) { const at = path.join(root, f), src = fs.readFileSync(at, 'utf8'); if (!/\.entity_(type|creator)\b/.test(src)) continue; let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch (e) { continue; }
  const cuts = [], walk = n => { if (!n || typeof n.type !== 'string') return;
    if (n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string')) { const s = src.slice(n.start + 1, n.end - 1);
      // (a list: a first column that opens the text, or a comma that does; at the outermost level, outside every bracket and every ${ })
      if (/^\s*(,\s*)?\w+\.\w+(\s+AS\s+\w+)?\s*,/.test(s) || /^\s*,\s*\w+\.\w+/.test(s)) { let d = 0, from = 0; const parts = []; for (let i = 0; i <= s.length; i++) { const c = s[i]; if (c === '(' || c === '{') d++; else if (c === ')' || c === '}') d--; else if ((c === ',' || i === s.length) && !d) { parts.push([from, i]); from = i + 1; } }
        for (const [a, b] of parts) { const t = s.slice(a, b), m = /^(\s*)([a-bd-z]\w*)\.entity_(type|creator)(\s*)$/.exec(t); if (m) cuts.push([n.start + 1 + a, n.start + 1 + b, m[1] + m[2] + '.entity_' + m[3] + ' AS ' + m[3] + m[4]]); else { const e = /^(\s*)([a-bd-z]\w*)\.entity_(type|creator)(\s+(FROM|JOIN|LEFT)\b[\s\S]*)$/.exec(t); if (e) cuts.push([n.start + 1 + a, n.start + 1 + b, e[1] + e[2] + '.entity_' + e[3] + ' AS ' + e[3] + e[4]]); } } } }
    for (const k of Object.keys(n)) if (k !== 'start' && k !== 'end') { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  walk(ast); if (!cuts.length) continue; cuts.sort((a, b) => a[0] - b[0]); let out = '', from = 0;
  for (const [s, e, to] of cuts) { if (s < from) continue; const ls = src.lastIndexOf('\n', s) + 1; console.log(f + ':' + src.slice(0, s).split('\n').length + '  ' + src.slice(Math.max(ls, s - 90), s).trim() + ' [' + src.slice(s, e).trim().slice(0, 60) + '] ' + src.slice(e, e + 50).replace(/\n[\s\S]*/, '')); out += src.slice(from, s) + to; from = e; places++; }
  out += src.slice(from); if (write) fs.writeFileSync(at, out); }
console.log(places + ' places' + (write ? ' written' : ''));
