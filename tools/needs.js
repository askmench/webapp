#!/usr/bin/env node
// https://mench.com/@6287 Apps
// What a stretch of a source needs from the rest of its file, and what the rest takes from it.
//
// The use: before a group of functions is taken out of server.js into an app's own file (apps/<id>.js), this says
// what would have to be handed to it and what would have to be answered back. The fewer of each, the cheaper the move.
//
//   node tools/needs.js server.js              every section of the file (by its heading comments), with both counts
//   node tools/needs.js server.js 574-643      one stretch of lines: the names it defines, needs and gives
//
// It reads the source with acorn (a development package: npm install). It counts names, not meanings: a name that is
// used inside a function under another meaning is counted all the same, so the lists err on the long side. A name
// marked [later] is defined further down the file, and one marked [let] can change after the file is loaded: neither
// can simply be handed over when the file starts, and is better asked for when it is needed.
'use strict';
const fs = require('fs'), path = require('path');

function read(file) {
  const acorn = require('acorn'), src = fs.readFileSync(file, 'utf8'), ast = acorn.parse(src, { ecmaVersion: 'latest', allowHashBang: true });
  const starts = [0]; for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  const lineOf = at => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid - 1; } return lo + 1; };
  const names = (p, out) => { if (!p) return out; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(x => names(x.value || x.argument, out)); else if (p.type === 'ArrayPattern') p.elements.forEach(x => names(x, out)); else if (p.type === 'AssignmentPattern') names(p.left, out); else if (p.type === 'RestElement') names(p.argument, out); return out; };
  const uses = (node, out) => { if (!node || typeof node.type !== 'string') return out;
    if (node.type === 'Identifier') { out.add(node.name); return out; }
    if (node.type === 'MemberExpression') { uses(node.object, out); if (node.computed) uses(node.property, out); return out; }
    if (node.type === 'Property' || node.type === 'MethodDefinition' || node.type === 'PropertyDefinition') { if (node.computed) uses(node.key, out); uses(node.value, out); return out; }
    for (const k of Object.keys(node)) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = node[k]; if (Array.isArray(v)) v.forEach(x => uses(x, out)); else if (v && typeof v.type === 'string') uses(v, out); }
    return out; };
  const stmts = ast.body.map(n => ({ line: lineOf(n.start), bytes: n.end - n.start, kind: n.type === 'VariableDeclaration' ? n.kind : n.type,
    defs: n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration' ? [n.id.name] : n.type === 'VariableDeclaration' ? n.declarations.flatMap(d => names(d.id, [])) : [], node: n }));
  const top = new Map(); stmts.forEach((s, i) => s.defs.forEach(d => top.set(d, i)));
  for (const s of stmts) { s.uses = [...uses(s.node, new Set())].filter(x => top.has(x) && !s.defs.includes(x)); delete s.node; }
  return { src, stmts, top };
}
// The statements that begin within [from, to], with what they define, need and give.
function stretch({ stmts, top }, from, to) {
  const inside = stmts.filter(s => s.line >= from && s.line <= to), defs = new Set(inside.flatMap(s => s.defs)), needs = new Set(), gives = new Map();
  for (const s of inside) for (const u of s.uses) if (!defs.has(u)) needs.add(u);
  for (const s of stmts) if (!(s.line >= from && s.line <= to)) for (const u of s.uses) if (defs.has(u)) gives.set(u, (gives.get(u) || 0) + 1);
  const mark = name => { const s = stmts[top.get(name)]; return name + (s.kind === 'let' ? '[let]' : '') + (s.line > to ? '[later]' : ''); };
  return { statements: inside.length, bytes: inside.reduce((n, s) => n + s.bytes, 0), defs: [...defs], needs: [...needs].map(mark), gives: [...gives].map(([name, n]) => name + '×' + n) };
}
// The sections of a file: from each heading comment ("/* ---------- name ---------- */", "// ---- name ----") to the next.
function sections(file) {
  const all = read(file), lines = all.src.split('\n'), heads = [{ line: 1, name: '(the top of the file)' }];
  lines.forEach((l, i) => { const m = /^\/\* -{10} (.*?) -{10}/.exec(l) || /^\/\/ -{4,} (.*?) -{4,}/.exec(l); if (m) heads.push({ line: i + 1, name: m[1] }); });
  return heads.map((h, i) => ({ ...h, ...stretch(all, h.line, (i + 1 < heads.length ? heads[i + 1].line : lines.length + 1) - 1) }));
}
module.exports = { read, stretch, sections };

if (require.main === module) {
  const [file, range] = process.argv.slice(2);
  if (!file) { console.error('node tools/needs.js <file> [from-to]'); process.exit(2); }
  const at = path.resolve(file);
  if (range) { const [from, to] = range.split('-').map(Number), s = stretch(read(at), from, to);
    console.log('lines ' + from + ' to ' + to + ': ' + s.statements + ' statements, ' + s.bytes + ' characters');
    console.log('defines (' + s.defs.length + '): ' + s.defs.join(' ')); console.log('needs from the rest (' + s.needs.length + '): ' + s.needs.join(' ')); console.log('the rest takes (' + s.gives.length + '): ' + s.gives.join(' ')); }
  else { console.log('  line   size  needs gives  section');
    for (const s of sections(at)) console.log(String(s.line).padStart(6) + String(Math.round(s.bytes / 1000)).padStart(6) + 'k' + String(s.needs.length).padStart(6) + String(s.gives.length).padStart(6) + '  ' + s.name.slice(0, 90)); }
}
