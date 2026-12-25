// every binding of the code: for a name, where it is declared, how, and how it is used. The page's parts are joined as the server joins them
const fs = require('fs'), path = require('path'), acorn = require(process.env.ACORN);
const { files, root } = require('./tok.js');
const OPTS = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true, sourceType: 'script' };
function patIds(p, out = []) { if (!p) return out; if (p.type === 'Identifier') out.push(p); else if (p.type === 'ObjectPattern') for (const q of p.properties) patIds(q.type === 'RestElement' ? q.argument : q.value, out); else if (p.type === 'ArrayPattern') for (const q of p.elements) patIds(q, out); else if (p.type === 'AssignmentPattern') patIds(p.left, out); else if (p.type === 'RestElement') patIds(p.argument, out); return out; }
// returns bindings: [{ name, kind, node, init, scope, refs: [Identifier nodes] }], unresolved refs Map
function analyse(ast) {
  const scopes = [], all = [];
  const scope = (parent, fn) => { const s = { parent, fn, vars: new Map() }; scopes.push(s); return s; };
  const declare = (s, id, kind, init) => { let b = s.vars.get(id.name); if (!b) { b = { name: id.name, kind, node: id, init, refs: [], scope: s }; s.vars.set(id.name, b); all.push(b); } b.refs.push(id); return b; };
  const fnScope = s => { while (!s.fn) s = s.parent; return s; };
  const refs = [];
  const seenDecl = new Set();
  function hoist(node, s) { // (what a module takes in is declared at its top)
    for (const n of Array.isArray(node) ? node : []) if (n && n.type === 'ImportDeclaration') for (const sp of n.specifiers) { declare(s, sp.local, 'import', null); seenDecl.add(sp.local); }
    // var and function declarations within this function; let/const/class at block level
    const body = (Array.isArray(node) ? node : [node]).map(n => n && n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n);
    for (const n of body) if (n && n.type) { if (n.type === 'VariableDeclaration' && n.kind !== 'var') for (const d of n.declarations) for (const id of patIds(d.id)) { declare(s, id, n.kind, d.id.type === 'Identifier' ? d.init : d.init && { destructured: d.init }); seenDecl.add(id); }
      else if (n.type === 'FunctionDeclaration') { declare(s, n.id, 'function', n); seenDecl.add(n.id); } else if (n.type === 'ClassDeclaration') { declare(s, n.id, 'class', n); seenDecl.add(n.id); } } }
  function vars(n, s) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(x => vars(x, s)); return; } if (!n.type) return; if (/Function/.test(n.type)) return; if (n.type === 'VariableDeclaration' && n.kind === 'var') for (const d of n.declarations) for (const id of patIds(d.id)) { declare(s, id, 'var', d.init); seenDecl.add(id); } for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') vars(n[k], s); }
  function walk(n, s) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const x of n) walk(x, s); return; } if (!n.type) return;
    switch (n.type) {
      case 'Program': { const c = scope(s, true); vars(n.body, c); hoist(n.body, c); n.body.forEach(x => walk(x, c)); return; }
      case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': {
        const c = scope(s, true); if (n.type === 'FunctionExpression' && n.id) { declare(c, n.id, 'fname', n); seenDecl.add(n.id); }
        for (const p of n.params) for (const id of patIds(p)) { declare(c, id, 'param', null); seenDecl.add(id); }
        for (const p of n.params) walkPat(p, c);
        if (n.body.type === 'BlockStatement') { vars(n.body.body, c); hoist(n.body.body, c); n.body.body.forEach(x => walk(x, c)); } else walk(n.body, c); return; }
      case 'BlockStatement': { const c = scope(s, false); hoist(n.body, c); n.body.forEach(x => walk(x, c)); return; }
      case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': { const c = scope(s, false); hoist(n.init || n.left, c); for (const k of ['init', 'left', 'right', 'test', 'update', 'body']) walk(n[k], c); return; }
      case 'SwitchStatement': { walk(n.discriminant, s); const c = scope(s, false); for (const x of n.cases) hoist(x.consequent, c); for (const x of n.cases) { walk(x.test, c); x.consequent.forEach(y => walk(y, c)); } return; }
      case 'CatchClause': { const c = scope(s, false); for (const id of patIds(n.param)) { declare(c, id, 'param', null); seenDecl.add(id); } hoist(n.body.body, c); n.body.body.forEach(x => walk(x, c)); return; }
      case 'VariableDeclaration': for (const d of n.declarations) { walkPat(d.id, s); walk(d.init, s); } return;
      case 'ClassDeclaration': case 'ClassExpression': walk(n.superClass, s); for (const m of n.body.body) { if (m.computed) walk(m.key, s); walk(m.value, s); } return;
      case 'MemberExpression': walk(n.object, s); if (n.computed) walk(n.property, s); return;
      case 'Property': if (n.computed) walk(n.key, s); if (n.shorthand) { refs.push([n.value.type === 'AssignmentPattern' ? n.value.left : n.value, s, n]); if (n.value.type === 'AssignmentPattern') walk(n.value.right, s); } else walk(n.value, s); return;
      case 'ImportDeclaration': return; case 'ExportNamedDeclaration': if (n.declaration) { walk(n.declaration, s); return; } for (const sp of n.specifiers) if (!n.source) refs.push([sp.local, s]); return;
      case 'LabeledStatement': walk(n.body, s); return; case 'BreakStatement': case 'ContinueStatement': return;
      case 'Identifier': if (!seenDecl.has(n)) refs.push([n, s]); return;
    }
    for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k], s);
  }
  function walkPat(p, s) { if (!p) return; if (p.type === 'AssignmentPattern') { walkPat(p.left, s); walk(p.right, s); } else if (p.type === 'ObjectPattern') p.properties.forEach(q => { if (q.type === 'RestElement') walkPat(q.argument, s); else { if (q.computed) walk(q.key, s); walkPat(q.value, s); } }); else if (p.type === 'ArrayPattern') p.elements.forEach(q => walkPat(q, s)); else if (p.type === 'RestElement') walkPat(p.argument, s); else if (p.type === 'MemberExpression') walk(p, s); else if (p.type === 'Identifier' && !seenDecl.has(p)) refs.push([p, s]); }
  walk(ast, null);
  const free = new Map();
  for (const [id, s, prop] of refs) { let c = s, b = null; while (c && !(b = c.vars.get(id.name))) c = c.parent; if (b) { b.refs.push(id); if (prop) (b.short = b.short || []).push(prop); } else { if (!free.has(id.name)) free.set(id.name, []); free.get(id.name).push(id); } }
  return { all, free, scopes };
}
// the units the code is read in: each file alone, and the page as one
function units() {
  const pp = require(root + '/pageparts.js'), page = pp.files(root), out = [];
  const read = f => fs.readFileSync(path.join(root, f), 'utf8');
  let at = 0, src = ''; const map = []; for (const f of page) { const s = read(f); map.push([src.length, f]); src += s; if (!src.endsWith('\n')) src += '\n'; }
  out.push({ name: 'PAGE', src, map });
  for (const f of files) if (!page.includes(f)) out.push({ name: f, src: read(f), map: [[0, f]] });
  return out;
}
const where = (u, pos) => { let f = u.map[0]; for (const m of u.map) if (m[0] <= pos) f = m; return { file: f[1], at: pos - f[0], line: u.src.slice(f[0], pos).split('\n').length }; };
module.exports = { analyse, units, where, OPTS, acorn, patIds };
if (require.main === module) {
  const names = process.argv.slice(2);
  for (const u of units()) { let ast; try { ast = acorn.parse(u.src, OPTS); } catch (e) { console.log('PARSE', u.name, e.message); continue; }
    const { all, free } = analyse(ast);
    for (const b of all) if (names.includes(b.name)) { const w = where(u, b.node.start); const called = b.refs.filter(r => /^\s*\(/.test(u.src.slice(r.end, r.end + 3))).length;
      if (called || b.kind === 'function') console.log(`${b.name}\t${w.file}:${w.line}\t${b.kind}\trefs ${b.refs.length} called ${called}\t${u.src.slice(u.src.lastIndexOf('\n', b.node.start) + 1, b.node.start + 130).split('\n')[0].trim().slice(0, 190)}`); }
    for (const n of names) if (free.has(n)) console.log('FREE', n, u.name, free.get(n).length); }
}
