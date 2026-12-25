// what is not a script: the look, the pages, the database's own file, the shapes, the documents
const fs = require('fs'), path = require('path'), R = require('./rules.js'), P = require('./prose.js');
const root = process.env.ROOT, out = process.env.OUT;
const files = require('child_process').execSync('git ls-files', { cwd: root, encoding: 'utf8' }).trim().split('\n');
const all = (s, f) => s.replace(/(?<![\w$])[A-Za-z_][A-Za-z0-9_$]*(?:-[A-Za-z0-9_$]+)*/g, w => R.name(w, f, { all: true }));
let n = 0; for (const f of files) { const ext = f.replace(/.*\./, ''); let to = null; const src = ['css', 'html', 'sql', 'ts', 'md', 'yml'].includes(ext) || /extension\/(manifest|package|defaults)\.json$|page\/order\.json$/.test(f) ? fs.readFileSync(path.join(root, f), 'utf8') : null; if (src === null) continue;
  if (ext === 'css') to = src.split(/(\/\*[\s\S]*?\*\/)/).map(p => p.startsWith('/*') ? P.prose(p, f) : p.replace(/([.#])([A-Za-z_][A-Za-z0-9_-]*)/g, (a, d, w) => /^notes?$/.test(w) ? a : d + R.name(w, f)).replace(/\[data-[a-z-]+/g, a => '[' + R.name(a.slice(1), f))).join('');
  else if (ext === 'html') to = src.replace(/(id|class|for|name)="([^"]*)"/g, (a, k, v) => k + '="' + v.split(/(\s+)/).map(w => /^notes?$/.test(w) ? w : R.name(w, f)).join('') + '"').replace(/<!--[\s\S]*?-->/g, c => P.prose(c, f));
  else if (ext === 'sql') to = src.split('\n').map(l => { const at = l.indexOf('--'); if (at < 0) return P.articles(all(l, f)); return all(l.slice(0, at), f) + P.prose(l.slice(at), f); }).join('\n');
  else if (ext === 'ts') to = src.split('\n').map(l => { const m = /(\/\/|\/\*\*?|^\s*\*)/.exec(l); if (!m) return all(l, f); return all(l.slice(0, m.index), f) + P.prose(l.slice(m.index), f); }).join('\n');
  else if (ext === 'md') to = P.prose(src, f);
  else if (ext === 'json') to = src.replace(/"(sources|posts)"/g, a => a).replace(/page\/posts\.js/g, 'page/intents.js');
  if (to !== null && to !== src) { fs.writeFileSync(path.join(out, f), to); n++; } }
console.log(n, 'other files');
