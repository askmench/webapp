// No list of choices is typed in the page (menus.js). Shervin, 21 December 2026, 11:06 am: "a platform that has very little
// code or any titles written inside of it. Rather, all of that is stored on-chain, and there's only code that reads the
// chain"; and on the 22nd, 1:07 am: "Nothing should be hard-coded in the code, and everything should be visible on-chain."
//
// The page is read with a parser, as the one program its parts make, and this fails where a list a person chooses or reads
// from is written out in it: a list of [key, "Name"] pairs, a table of { key: "Name" }, or two and more <option>, <th>,
// <dt> or tabs in a row whose names are texts of the code. Such a list is declared in menus.js (or in the app's own
// apps/<id>.menus.js) and drawn with menuPairs, menuOpts, menuHeads, menuCells or menuSay: see "Adding a menu" in AGENTS.md.
// A sentence, a button of its own (Save, Cancel) and the label of a field are texts: each is a source too, under @Words.
// Run: node menus.typed.test.js        What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), acorn = require('acorn'), pageparts = require('./pageparts.js');
const SAY = new Set(['Tx', 'Hx', 'Mx']);
// a name: a text with no value put into it (one with a value in it is a sentence about something)
const name = n => n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && SAY.has(n.callee.name) && n.arguments.length === 2 && n.arguments[1].type === 'Literal' ? String(n.arguments[1].value) : null;
const flat = n => n.type === 'BinaryExpression' && n.operator === '+' ? [...flat(n.left), ...flat(n.right)] : n.type === 'ParenthesizedExpression' ? flat(n.expression) : [n];
// what a chain of strings says, in order: the text of a string, and { name } for a name; what is chosen between is read whole
const said = n => flat(n).flatMap(o => o.type === 'Literal' ? [String(o.value)] : name(o) !== null ? [{ name: name(o) }] : o.type === 'ConditionalExpression' ? [...said(o.consequent), ...said(o.alternate)] : o.type === 'LogicalExpression' ? said(o.right) : ['\u0001']);
const ROW = { option: /<option[^>]*>$/, 'column of a table': /<th[^>]*>$/, 'line of a list of facts': /<dt[^>]*>$/, tab: /role="tab"[^>]*>(<[^>]*>)*$/ };

function typed(src) {
  const out = [], seen = new Set(), add = (n, what, names) => { if (names.length >= 2 && !seen.has(n.start)) { seen.add(n.start); out.push({ line: n.loc.start.line, what, names }); } };
  const walk = (n, inside) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(x => walk(x, false));
    if (n.type === 'ArrayExpression') { const pairs = n.elements.filter(e => e && e.type === 'ArrayExpression' && e.elements[0] && e.elements[0].type === 'Literal').map(e => e.elements.slice(1).map(name).find(x => x !== null)).filter(x => x !== undefined); add(n, 'list of [key, name]', pairs); }
    if (n.type === 'ObjectExpression') { const all = n.properties.filter(p => p.type === 'Property' && p.kind === 'init').map(p => name(p.value)); if (all.length && all.filter(x => x !== null).length === all.length) add(n, 'table of names', all); }
    if (n.type === 'BinaryExpression' && n.operator === '+' && !inside) {
      let html = ''; const hits = {};
      for (const p of said(n)) { if (typeof p === 'string') { html += p; continue; } for (const k in ROW) if (ROW[k].test(html)) (hits[k] || (hits[k] = [])).push(p.name); html += '\u0002'; }
      for (const k in hits) add(n, k + ' after ' + k, hits[k]);
    }
    for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (v && typeof v === 'object') walk(v, n.type === 'BinaryExpression' && n.operator === '+'); }
  };
  walk(acorn.parse(src, { ecmaVersion: 'latest', locations: true }), false);
  return out;
}

// what is let stand, and why: the answers of the About page's glossary and its sentences about the parts of Mench are prose
const PROSE = { 'apps/3895523.page.js': 'About is prose: what the code does with each user, said in sentences' };
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n  ' + e.message); process.exitCode = 1; } };

test('the check sees a list written out, in each of the shapes one is written in', () => {
  assert.strictEqual(typed(`const T = [['a', Tx('SayA', "First")], ['b', Tx('SayB', "Second")]];`).length, 1);
  assert.strictEqual(typed(`const T = { a: Tx('SayA', "First"), b: Hx('SayB', "Second") };`).length, 1);
  assert.strictEqual(typed(`const h = '<select><option value="a">' + Hx('SayA', "First") + '</option><option value="b"' + (x ? ' selected' : '') + '>' + Hx('SayB', "Second") + '</option></select>';`).length, 1);
  assert.strictEqual(typed(`const h = '<tr><th>' + Hx('SayA', "First") + '</th><th>' + Hx('SayB', "Second") + '</th></tr>';`).length, 1);
  assert.deepStrictEqual(typed(`const h = '<select>' + menuOpts('Orders', now) + '</select><button>' + Hx('SaySave', "Save") + '</button>', t = [Tx('SayN', "{} of {}", a, b), Tx('SayM', "{} left", c)];`), []);
});
test('no list a person chooses or reads from is typed in the page', () => {
  const found = typed(pageparts.code()).map(x => ({ ...x, ...pageparts.where(x.line) })).filter(x => !PROSE[x.file]);
  assert.deepStrictEqual(found.map(x => x.file + ':' + x.line + ' ' + x.what + ': ' + x.names.join(', ')), [], 'declare it as a menu, so it is a list of sources on the ledger ("Adding a menu", AGENTS.md)');
});
console.log('menus.typed: ' + passed + ' tests passed');
