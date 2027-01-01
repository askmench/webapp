// https://mench.com/@3898679 Interface
// A style stands with what draws it. What one app's own parts alone draw is dressed in apps/<id>.css, which comes with that app's code; web/styles.css is what every page shares (pageparts.js). This reads what
// each part of the page says in its texts and every selector of every sheet, and names the styles that stand in the wrong one, or dress what nobody draws. Run: node sheets.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), pageparts = require('./pageparts'), acorn = require('./tools/words.js').findAcorn();
if (!acorn) { console.log('sheets: not read (no parser here: npm install brings acorn)'); process.exit(0); }
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const WORD = /[A-Za-z][A-Za-z0-9_-]*/g, words = (t, into) => { for (const w of String(t).match(WORD) || []) into.add(w); };
// worn by an icon that Mench names (page/icons.js), or a method as the API says it: the page never spells them
const ELSEWHERE = /^(fa|fa-spin-.*|GET|INTENT|PATCH|PUT|DELETE)$/;

/** What a part says: the words of its strings, its templates and its keys */
function said(src) {
  const out = new Set(); (function walk(n) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk);
    if (n.type === 'Literal') words(typeof n.value === 'string' ? n.value : n.regex ? n.regex.pattern : '', out); else if (n.type === 'TemplateElement') words(n.value.raw, out); else if (n.type === 'Property' && !n.computed) words(n.key.name || n.key.value, out);
    for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k]);
  })(acorn.parse(src, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true })); return out;
}
/** Every selector of a sheet by itself, with its line: those in an @media too, and not the steps of an @keyframes */
function selectors(css) {
  const s = css.replace(/\/\*[^]*?\*\//g, m => m.replace(/[^\n]/g, ' ')), out = [], open = []; let from = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"' || s[i] === "'") i = s.indexOf(s[i], i + 1); else if (s[i] === ';') from = i + 1; else if (s[i] === '}') { open.pop(); from = i + 1; }
    else if (s[i] === '{') { const head = s.slice(from, i), at = /^\s*@(\w+)/.exec(head), line = s.slice(0, from + head.search(/\S/)).split('\n').length; if (!at && open.every(x => x === 'group')) for (const sel of commas(head)) out.push({ line, sel }); open.push(at && /^(media|supports|container|layer)$/.test(at[1]) ? 'group' : 'block'); from = i + 1; }
  }
  return out;
}
const commas = s => { const out = []; let deep = 0, at = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '(' || s[i] === '[') deep++; else if (s[i] === ')' || s[i] === ']') deep--; else if (s[i] === ',' && !deep) { out.push(s.slice(at, i)); at = i + 1; } } out.push(s.slice(at)); return out.map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean); };
/** The names a selector cannot do without: classes, ids and data- attributes, not those in a :not(). Of a choice (:is, :has …) each side by itself, as { any } */
function needs(sel) {
  const out = []; let s = sel; for (;;) { const m = /:([a-z-]+)\(/.exec(s); if (!m) break; let deep = 1, i = m.index + m[0].length; const from = i; while (deep && i < s.length) { if (s[i] === '(') deep++; else if (s[i] === ')') deep--; i++; }
    const inside = commas(s.slice(from, i - 1)); if (m[1] !== 'not' && !/^nth/.test(m[1])) out.push(...(inside.length > 1 ? [{ any: inside.map(needs) }] : needs(inside[0] || ''))); s = s.slice(0, m.index) + s.slice(i); }
  for (const m of s.matchAll(/\[([a-zA-Z][a-zA-Z0-9-]*)[^\]]*\]|[.#]([A-Za-z_][A-Za-z0-9_-]*)/g)) { if (m[2]) out.push(m[2]); else if (/^data-/.test(m[1])) out.push(m[1]); } return out;
}
const PARTS = [...pageparts.files(), ...pageparts.scripts()].map(f => ({ id: pageparts.appOf(f) || 'page', src: pageparts.read(f) })).map(p => ({ ...p, words: said(p.src) }));
// what the server writes as HTML itself, and the page it sends
const SERVER = new Set(); for (const f of [...fs.readdirSync(__dirname).filter(f => /\.js$/.test(f)), ...fs.readdirSync(path.join(__dirname, 'apps')).filter(f => /\.js$/.test(f) && !/\.page\.|\.browser\./.test(f)).map(f => 'apps/' + f), 'web/index.html', 'web/icons.js']) { if (/test/.test(f)) continue;
  const t = pageparts.read(f); for (const m of t.matchAll(/(?:class|id)=\\?["']([^"'<>]*)/g)) words(m[1], SERVER); for (const m of t.matchAll(/\bdata-[a-z0-9-]+/g)) SERVER.add(m[0]); }
const known = new Map();
/** Who says a name: 'page', 'server', or an app by its number. A name may be put together from its beginning ('st-' + state, 'n' + 3), and a data- attribute be read as dataset.its */
function who(name) {
  if (known.has(name)) return known.get(name); const out = new Set(SERVER.has(name) ? ['server'] : []), begins = [name.slice(0, name.lastIndexOf('-') + 1), (/^(.*?[A-Za-z_-])\d+$/.exec(name) || [])[1]].filter(Boolean), read = /^data-/.test(name) && new RegExp('dataset\\.' + name.slice(5).replace(/-([a-z0-9])/g, (a, c) => c.toUpperCase()) + '\\b');
  for (const p of PARTS) if (p.words.has(name) || (read ? read.test(p.src) : begins.some(b => p.words.has(b)))) out.add(p.id); known.set(name, out); return out;
}
/** The app whose parts alone draw what a selector is about, or '' */
function appOf(list) {
  const apps = new Set(); for (const n of list) { if (n.any) { const each = n.any.map(appOf); if (each[0] && each.every(a => a === each[0])) apps.add(each[0]); } else { const by = who(n); if (by.size === 1 && /^\d+$/.test([...by][0])) apps.add([...by][0]); } }
  return apps.size === 1 ? [...apps][0] : '';
}

test('a selector is read for the names it cannot do without', () => {
  assert.deepStrictEqual(selectors('/* .x { */ .a, .b > i { color: red }\n@media (max-width: 9px) { .c:hover { top: 0 } }\n@keyframes k { from { top: 0 } }\n.d::before { content: "{"; }').map(x => x.line + ' ' + x.sel), ['1 .a', '1 .b > i', '2 .c:hover', '4 .d::before']);
  assert.deepStrictEqual([needs('.a .b:not(.c, .d) > i[data-go="1"]'), needs(':is(.a, .b) .c'), needs('body:has(#x) .y:nth-child(2n + 1)')], [['a', 'b', 'data-go'], [{ any: [['a'], ['b']] }, 'c'], ['x', 'y']]);
});
test('a style stands with what draws it', () => {
  const wrong = []; for (const id of ['', ...pageparts.styled()]) for (const { line, sel } of selectors(pageparts.read(pageparts.sheetOf(id)))) { const its = appOf(needs(sel)); if (its !== id) wrong.push(pageparts.sheetOf(id) + ':' + line + '  ' + sel + '  belongs in ' + pageparts.sheetOf(its)); }
  assert.ok(!wrong.length, 'what one app\'s own parts alone draw is dressed in the sheet of that app, and what several draw in the one every page shares:\n  ' + wrong.slice(0, 30).join('\n  ') + (wrong.length > 30 ? '\n  and ' + (wrong.length - 30) + ' more' : ''));
});
test('a style dresses what somebody draws', () => {
  const dead = []; for (const id of ['', ...pageparts.styled()]) for (const { line, sel } of selectors(pageparts.read(pageparts.sheetOf(id)))) for (const n of needs(sel)) if (!n.any && !ELSEWHERE.test(n) && !who(n).size) dead.push(pageparts.sheetOf(id) + ':' + line + '  ' + sel + '  (' + n + ')');
  assert.ok(!dead.length, 'no part of the page says this name, nor does the server: take the style out, or say at the top of sheets.test.js where it comes from:\n  ' + dead.slice(0, 30).join('\n  '));
});
test('one line hides whatever is hidden', () => {
  const again = []; for (const id of ['', ...pageparts.styled()]) { const css = pageparts.read(pageparts.sheetOf(id)).replace(/\/\*[^]*?\*\//g, ''); if (!id) assert.ok(css.includes('\n[hidden] { display: none !important; }\n'), 'the line itself is gone: what a class shows would show though it is hidden');
    for (const m of css.matchAll(/([^{}]*)\{\s*display:\s*none[^{};]*;?\s*\}/g)) for (const sel of commas(m[1])) if (sel !== '[hidden]' && /\[hidden\][^\s>+~]*$/.test(sel)) again.push(pageparts.sheetOf(id) + ' ' + sel); }
  assert.deepStrictEqual(again, [], 'said again of one thing');
});
test('what an intent on its own page is called beside that (.now.replied) is the name of nothing else, or the style of that other thing lays out the whole page of the intent', () => {
  const all = selectors(pageparts.read('web/styles.css')).map(x => x.sel), beside = new Set(all.flatMap(s => [...s.matchAll(/(?:^|\s)\.now\.([a-z][\w-]*)/g)].map(m => m[1]))); assert.ok(beside.size);
  assert.deepStrictEqual(all.filter(s => [...beside].some(k => new RegExp('^\\.' + k + '(?![\\w-])').test(s))), []);
});
if (!process.exitCode) console.log('sheets: ' + pageparts.styled().length + ' apps with styles of their own, ' + passed + ' tests passed');
