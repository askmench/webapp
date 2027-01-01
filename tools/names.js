// https://mench.com/@3904955 Mench Tests
// The names of a program: what it declares, and what it says that is declared nowhere it can be seen from. For names.test.js and page/bring.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const acorn = require('./words.js').findAcorn();

// The names a program declares at its top, and those it says without declaring them, each with the line, and whether it says it while it is run or only later, inside a function
const bound = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(x => bound(x.type === 'RestElement' ? x.argument : x.value)) : p.type === 'ArrayPattern' ? p.elements.flatMap(bound) : bound(p.type === 'AssignmentPattern' ? p.left : p.argument);
const declared = body => body.flatMap(s => (s.type === 'VariableDeclaration' ? s.declarations.flatMap(d => bound(d.id)) : /^(Function|Class)Declaration$/.test(s.type) ? (s.id ? [s.id.name] : []) : s.type === 'ImportDeclaration' ? s.specifiers.map(x => x.local.name) : /^Export/.test(s.type) && s.declaration ? declared([s.declaration]) : []));
// (`sourceType`: a file of the extension is a module, and what it takes from another one is declared as well)
function names(src, sourceType = 'script') {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowReturnOutsideFunction: true, allowHashBang: true, locations: true }), says = new Map();
  (function walk(n, scopes, inside, key, up) {
    if (!n) return; if (Array.isArray(n)) return n.forEach(x => walk(x, scopes, inside, key, up)); if (typeof n.type !== 'string' || n.type === 'ImportDeclaration') return;
    if (n.type === 'Identifier') {
      if ((up.type === 'MemberExpression' && key === 'property' && !up.computed) || (up.type === 'Property' && key === 'key' && !up.computed) || (/Definition$/.test(up.type) && key === 'key') || /^(Labeled|Break|Continue)/.test(up.type) || (up.type === 'ExportSpecifier' && key === 'exported') || (up.type === 'UnaryExpression' && up.operator === 'typeof')) return;
      if (!scopes.some(s => s.has(n.name))) { const had = says.get(n.name) || { line: n.loc.start.line, early: false }; if (!inside) had.early = true; says.set(n.name, had); } return; }
    const fn = /Function/.test(n.type), own = fn ? [...n.params.flatMap(bound), ...(n.type === 'FunctionExpression' && n.id ? [n.id.name] : []), 'arguments', ...(n.body.type === 'BlockStatement' ? declared(n.body.body) : [])] : n.type === 'BlockStatement' ? declared(n.body) : n.type === 'CatchClause' ? bound(n.param)
      : n.type === 'SwitchStatement' ? n.cases.flatMap(c => declared(c.consequent)) : /^For/.test(n.type) ? declared([n.init || n.left].filter(x => x && x.type === 'VariableDeclaration')) : n.type === 'ClassExpression' && n.id ? [n.id.name] : [];
    const at = own.length ? [new Set(own), ...scopes] : scopes;
    for (const k in n) if (k !== 'loc' && !(fn && k === 'id')) walk(n[k], at, inside || fn, k, n);
  })(ast.body, [], false, '', { type: '' });
  return { has: new Map(ast.body.flatMap(s => declared([s]).map(name => [name, s]))), says };
}

module.exports = { acorn, names };
