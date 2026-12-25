// one file of the code in the new words: names by what they stand for, strings and patterns word by word, comments as prose
const fs = require('fs'), path = require('path'), { files, tokens, root } = require('./tok.js'), { analyse, units, where, OPTS, acorn } = require('./scope.js'), R = require('./rules.js'), P = require('./prose.js');
const OUT = process.env.OUT || root;
const edits = new Map(), put = (f, a, b, text) => { if (!edits.has(f)) edits.set(f, []); edits.get(f).push([a, b, text]); };
const report = { short: 0, vars: 0, props: 0, strs: 0, comments: 0 };
const ctxKept = (file, src, a, b) => { if (R.STAY.test(file)) return true; const c = R.kept(file), s = around(src, a, b); return c.some(re => re.test(s)) || R.KEEP_ALL.some(re => re.test(s)); };
const around = (src, a, b) => src.slice(Math.max(0, a - 44), a) + '⟪' + src.slice(a, b) + '⟫' + src.slice(b, b + 30);
const W = /user|post|note|source/i;
const dupe = new Set();
/* ---------- names ---------- */
for (const u of units()) {
  const mod = /^extension\//.test(u.name); let ast; try { ast = acorn.parse(u.src, { ...OPTS, sourceType: mod ? 'module' : 'script' }); } catch (e) { console.error('PARSE', u.name, e.message); process.exit(1); }
  const { all, free } = analyse(ast), done = new Map();      // identifier start → new name
  for (const b of all) { if (!W.test(b.name)) continue; const at = where(u, b.node.start); if (R.STAY.test(at.file)) { for (const r of b.refs) done.set(r.start, b.name); continue; } const made = u.src.slice(b.node.start, b.node.start + 60);
    const keep = R.KEEP_VARS.some(([f, n, re]) => f === at.file && n === b.name && re.test(made)); const own = R.VAR_TO.find(([f, n, re]) => f === at.file && n === b.name && re.test(made)); const to = own ? own[3] : keep ? b.name : R.name(b.name, at.file);
    for (const r of b.refs) done.set(r.start, to); }
  for (const [n, ids] of free) if (W.test(n)) for (const id of ids) done.set(id.start, n);      // a global of the browser
  const prop = (k, short) => { if (!W.test(k.name)) return k.name; const at = where(u, k.start), a = at.at; const full = u.map.length > 1 ? null : u.src; const src = full || fs.readFileSync(path.join(root, at.file), 'utf8'); if (ctxKept(at.file, src, a, a + k.name.length)) return k.name; return R.name(k.name, at.file, { all: R.forced(at.file, around(src, a, a + k.name.length)) }); };
  const seen = new Set(), rename = (id, to) => { if (seen.has(id.start)) return; seen.add(id.start); if (to === id.name) return; const at = where(u, id.start); put(at.file, at.at, at.at + id.name.length, to); };
  (function walk(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(walk); return; } if (!n.type) return;
    if (n.type === 'Property' && !n.computed && n.key.type === 'Identifier') {
      const to = prop(n.key);
      if (n.shorthand) { const v = n.value.type === 'AssignmentPattern' ? n.value.left : n.value, vt = done.has(v.start) ? done.get(v.start) : v.name; if (seen.has(v.start)) return; seen.add(v.start);
        if (to !== n.key.name || vt !== v.name) { const at = where(u, v.start); put(at.file, at.at, at.at + v.name.length, to === vt ? to : to + ': ' + vt); report.short++; }
        if (n.value.type === 'AssignmentPattern') walk(n.value.right); return; }
      rename(n.key, to); report.props++; walk(n.value); return; }
    if ((n.type === 'MethodDefinition' || n.type === 'PropertyDefinition') && !n.computed) { rename(n.key, prop(n.key)); walk(n.value); return; }
    if (n.type === 'MemberExpression') { walk(n.object); if (n.computed) walk(n.property); else if (n.property.type === 'Identifier') { rename(n.property, prop(n.property)); report.props++; } return; }
    if (n.type === 'ImportSpecifier' || n.type === 'ExportSpecifier') { const a = n.imported || n.local, b = n.local || n.exported; const to = R.name(a.name, u.name), vt = done.get((n.local || a).start) || to; if (a.start === (n.local || a).start && (!n.exported || n.exported.start === a.start)) rename(a, to === vt ? to : to + ' as ' + vt); else { rename(a, to); if (n.local) rename(n.local, vt); if (n.exported) rename(n.exported, R.name(n.exported.name, u.name)); } return; }
    if (n.type === 'Identifier') { if (done.has(n.start)) { rename(n, done.get(n.start)); report.vars++; } return; }
    for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k]); })(ast);
}
/* ---------- strings, templates, patterns and comments ---------- */
for (const f of files) { const src = fs.readFileSync(path.join(root, f), 'utf8'); for (const x of tokens(src, f)) { if (x.kind === 'name' || !W.test(x.value)) continue;
    if (x.kind === 'comment') { if (f === 'extension/content.js') continue; const to = P.comment(x.value, f); if (to !== x.value) { put(f, x.start, x.end, src.slice(x.start, x.start + 2) + to + (x.block ? '*/' : '')); report.comments++; } continue; }
    const to = P.string(x.value, f, src, x); if (to !== x.value) { put(f, x.start, x.end, to); report.strs++; } } }
/* ---------- written ---------- */
let n = 0; for (const [f, list] of edits) { let s = fs.readFileSync(path.join(root, f), 'utf8'); list.sort((a, b) => b[0] - a[0]); for (let i = 1; i < list.length; i++) if (list[i][1] > list[i - 1][0]) { console.error('OVERLAP', f, list[i], list[i - 1]); } for (const [a, b, t] of list) s = s.slice(0, a) + t + s.slice(b); fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); n++; }
console.log(n, 'files', report);
