// https://mench.com/@3904955 Mench Tests
// What a file asks of another file is there. Most files are a function that is handed what it needs (`module.exports = ({ q, ai }) => …`), so a function
// that is asked for and was never handed, or that left the file it stood in, would fail only in front of whoever presses the button. This reads every file
// and fails before that: for a name a file takes and is not handed, and for a function it asks of a thing whose functions are all written out.
// What is put together as the site runs (the API's table, whatever Object.assign fills) is not read here. Run: node handed.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), acorn = require('./tools/words.js').findAcorn();
if (!acorn) { console.log('handed: not read (no parser here: npm install brings acorn)'); process.exit(0); }
/** @param {Map<string, string>} texts each file by its path */
function missing(texts) {
  const trees = new Map([...texts].map(([f, src]) => [f, acorn.parse(src, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowHashBang: true, locations: true })]));
  const kids = (n, see) => { for (const k in n) { const v = n[k]; if (!v || typeof v !== 'object' || k === 'loc') continue; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') see(x); } else if (typeof v.type === 'string') see(v); } };
  const each = (n, see) => { see(n); kids(n, x => each(x, see)); };
  const isFn = n => !!n && /^(Arrow)?Function/.test(n.type), isExports = n => n.type === 'MemberExpression' && n.object.name === 'module' && n.property.name === 'exports', keyOf = p => p.computed ? null : String(p.key.name || p.key.value);
  const bind = (p, s) => { if (!p) return s; if (p.type === 'Identifier') s.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(x => bind(x.argument || x.value, s)); else if (p.type === 'ArrayPattern') p.elements.forEach(x => bind(x, s)); else bind(p.left || p.argument, s); return s; };
  // the file a require() leads to, and what that file gives: a function that is handed things, or an object
  const fileOf = (from, n) => { const to = n && n.type === 'CallExpression' && n.callee.name === 'require' && n.arguments[0] && String(n.arguments[0].value); return to && to.startsWith('.') ? [to, to + '.js'].map(x => path.join(path.dirname(from), x)).find(x => trees.has(x)) || null : null; };
  const gives = new Map([...trees].map(([f, tree]) => { const g = { is: null, more: new Set() }; each(tree, n => { if (n.type !== 'AssignmentExpression') return; if (isExports(n.left)) g.is = n.right; else if (n.left.type === 'MemberExpression' && isExports(n.left.object) && !n.left.computed) g.more.add(n.left.property.name); }); return [f, g]; }));
  // the names a file (or the function it is) gives a value once, and those that are filled as the site runs
  const tops = new Map([...trees].map(([f, tree]) => { const m = new Map(), fn = gives.get(f).is, add = body => body.filter(s => s.type === 'VariableDeclaration').forEach(s => s.declarations.forEach(d => { if (d.id.type === 'Identifier' && d.init) m.set(d.id.name, m.has(d.id.name) ? null : d.init); }));
    add(tree.body); if (isFn(fn) && fn.body.type === 'BlockStatement') add(fn.body.body); return [f, m]; }));
  const filled = new Map([...trees].map(([f, tree]) => { const m = new Map(); each(tree, n => { if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'Object' && n.arguments[0] && n.arguments[0].type === 'Identifier') m.set(n.arguments[0].name, null);
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'Identifier' && m.get(n.left.object.name) !== null) m.set(n.left.object.name, n.left.computed ? null : (m.get(n.left.object.name) || new Set()).add(n.left.property.name)); }); return [f, m]; }));
  // what a thing holds, or null where that is not all written out
  const holds = (v, f, on = new Set()) => {
    if (!v) return null;
    if (v.type === 'Identifier') { const at = f + ' ' + v.name, more = filled.get(f).get(v.name); if (on.has(at) || more === null) return null; const own = holds(tops.get(f).get(v.name), f, new Set([...on, at])); return own && new Set([...own, ...(more || [])]); }
    if (v.type === 'ObjectExpression') { const all = new Set(); for (const p of v.properties) { const some = p.type === 'SpreadElement' ? holds(p.argument, f, on) : keyOf(p) === null ? null : [keyOf(p)]; if (!some) return null; some.forEach(k => all.add(k)); } return all; }
    const whole = fileOf(f, v); if (whole) { const g = gives.get(whole); if (isFn(g.is)) return null; const own = g.is ? holds(g.is, whole, on) : new Set(); return own && new Set([...own, ...g.more]); }
    const made = v.type === 'CallExpression' && fileOf(f, v.callee), fn = made && gives.get(made).is; if (!made || !isFn(fn)) return null;
    if (fn.body.type !== 'BlockStatement') return holds(fn.body, made, on);
    const ends = fn.body.body.filter(s => s.type === 'ReturnStatement'); return ends.length === 1 ? holds(ends[0].argument, made, on) : null;
  };
  // what is asked of each name of a file, but for the places that have a name of their own spelled the same
  const own = n => { const s = new Set(), says = x => { if (x && x.type === 'VariableDeclaration') x.declarations.forEach(d => bind(d.id, s)); else if (x && /^(Function|Class)Declaration/.test(x.type)) bind(x.id, s); };
    if (isFn(n)) n.params.forEach(p => bind(p, s)); if (n.type === 'BlockStatement') n.body.forEach(says); if (/^For/.test(n.type)) says(n.init || n.left); if (n.type === 'CatchClause') bind(n.param, s); if (n.type === 'SwitchStatement') n.cases.forEach(c => c.consequent.forEach(says)); return s; };
  const uses = new Map([...trees].map(([f, tree]) => { const m = new Map(), fn = gives.get(f).is, outer = [tree, fn, fn && fn.body];
    (function walk(n, hid) { if (!outer.includes(n)) { const s = own(n); if (s.size) hid = [...hid, s]; }
      if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && !hid.some(s => s.has(n.object.name))) { if (!m.has(n.object.name)) m.set(n.object.name, []); m.get(n.object.name).push([n.property.name, n.loc.start.line]); } kids(n, x => walk(x, hid)); })(tree, []); return [f, m]; }));
  const out = new Set(); let looked = 0;
  const ask = (f, name, has, by) => { if (!has) return; looked++; for (const [k, line] of uses.get(f).get(name) || []) if (!has.has(k) && !(k in Function.prototype)) out.add(f + ':' + line + ' asks ' + name + ' for ' + k + ', which ' + by + ' does not have'); };
  for (const [f, tree] of trees) {
    for (const [name, v] of tops.get(f)) if (v && v.type !== 'ObjectExpression') ask(f, name, holds({ type: 'Identifier', name }, f), 'it');
    each(tree, n => { const to = n.type === 'CallExpression' && fileOf(f, n.callee), fn = to && gives.get(to).is, takes = isFn(fn) && fn.params[0]; if (!takes || takes.type !== 'ObjectPattern' || !n.arguments[0] || n.arguments[0].type !== 'ObjectExpression') return;
      const given = n.arguments[0].properties, all = given.every(p => p.type === 'Property'), of = new Map(given.filter(p => p.type === 'Property').map(p => [keyOf(p), p.value])), by = f + ':' + n.loc.start.line;
      for (const p of takes.properties.filter(x => x.type === 'Property')) { const local = p.value.type === 'AssignmentPattern' ? p.value.left : p.value;
        if (!of.has(keyOf(p))) { if (all && local === p.value) out.add(to + ' takes ' + keyOf(p) + ', and ' + by + ' does not hand it'); } else if (local.type === 'Identifier') ask(to, local.name, holds(of.get(keyOf(p)), f), 'what ' + by + ' hands it'); } });
  }
  return { out: [...out], looked };
}
// that it sees what it is for
const sees = (server, app) => missing(new Map([['server.js', server.replace(/\bneed\(/g, 'require(')], ['apps/1.js', app], ['one.js', 'module.exports = { a: 1 };\nmodule.exports.b = 2;']])).out;
const APP = "module.exports = ({ q, ai, log = () => {} }) => {\n  const f = async () => ai.b(await ai.a());\n  const g = ai => ai.c;\n  return { f, g };\n};";
assert.deepStrictEqual(sees("const app = need('./apps/1')({ q, ai: { a: 1, b: 2 } }); app.f();", APP), []);
assert.deepStrictEqual(sees("const app = need('./apps/1')({ q, ai: { a: 1 } }); app.f();", APP), ['apps/1.js:2 asks ai for b, which what server.js:1 hands it does not have']);
assert.deepStrictEqual(sees("const app = need('./apps/1')({ ai: { a: 1, b: 2 } }); app.h();", APP), ['server.js:1 asks app for h, which it does not have', 'apps/1.js takes q, and server.js:1 does not hand it']);
assert.deepStrictEqual(sees("const ai = need('./one'); ai.b; ai.z; need('./apps/1')({ q, ai });", APP), ['server.js:1 asks ai for z, which it does not have'], 'a file that is an object, with what it is given one by one');
assert.deepStrictEqual(sees("const ai = need('./one'); ai.z = 1; ai.z; const two = need('./one'); Object.assign(two, more); two.y; need('./apps/1')({ q, ai: two });", APP), [], 'what is filled as the site runs');

const texts = new Map(['.', 'apps', 'db', 'engine', 'tools'].flatMap(dir => fs.readdirSync(path.join(__dirname, dir)).filter(f => /\.js$/.test(f) && !/\.(test|page|browser)(\..*)?\.js$/.test(f)).map(f => [path.join(dir, f), fs.readFileSync(path.join(__dirname, dir, f), 'utf8')])));
const { out, looked } = missing(texts);
assert.deepStrictEqual(out, [], 'asked for, and not there'); assert.ok(looked > 300, 'the files hand each other what they need: ' + looked);
console.log('handed: ' + texts.size + ' files, ' + looked + ' things one is given by another, and all that is asked of them is there');
