// https://mench.com/@3904955 Test Cases
// Every name a file uses is declared: in it, or by what runs it. A function taken out while something still calls it, or a name spelled
// otherwise, fails here and not in front of whoever presses the button. Run: node names.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), acorn = require('./tools/words.js').findAcorn(), pageparts = require('./pageparts');
if (!acorn) { console.log('names: not read (no parser here: npm install brings acorn)'); process.exit(0); }
const NODE = new Set([...Object.getOwnPropertyNames(globalThis), 'require', 'module', 'exports', '__dirname', '__filename', 'arguments', 'undefined']);
// what a browser gives a page, as far as the page uses it
const BROWSER = new Set([...Object.getOwnPropertyNames(globalThis), 'arguments', 'undefined', ...`window document navigator location history localStorage sessionStorage caches screen getSelection matchMedia alert self
  requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback scrollTo scrollBy innerWidth innerHeight scrollX scrollY pageYOffset devicePixelRatio visualViewport getComputedStyle addEventListener removeEventListener
  Image Audio Option Node NodeFilter Element HTMLElement HTMLInputElement HTMLTextAreaElement HTMLDialogElement HTMLAnchorElement Range Selection DOMParser MutationObserver ResizeObserver IntersectionObserver CSS FileReader DataTransfer
  MediaRecorder MediaStream AudioContext webkitAudioContext OfflineAudioContext SpeechRecognition webkitSpeechRecognition speechSynthesis SpeechSynthesisUtterance XMLHttpRequest KeyboardEvent MouseEvent PointerEvent InputEvent ClipboardItem
  Notification createImageBitmap OffscreenCanvas Path2D EventSource isSecureContext closed parent top opener origin crypto indexedDB PasswordCredential PublicKeyCredential CloseWatcher`.split(/\s+/)]);
function unknown(src, given, sourceType = 'script') {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowReturnOutsideFunction: true, allowHashBang: true, locations: true }), said = new Set(), used = [];
  const bind = p => { if (!p) return; if (p.type === 'Identifier') said.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(x => bind(x.type === 'RestElement' ? x.argument : x.value)); else if (p.type === 'ArrayPattern') p.elements.forEach(bind);
    else if (p.type === 'AssignmentPattern') bind(p.left); else if (p.type === 'RestElement') bind(p.argument); };
  (function walk(n, k, up) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'VariableDeclarator') bind(n.id); if (/Function/.test(n.type)) { bind(n.id); n.params.forEach(bind); } if (/^Class/.test(n.type)) bind(n.id); if (n.type === 'CatchClause') bind(n.param); if (/^Import/.test(n.type) && n.local) bind(n.local);
    if (n.type === 'Identifier' && !(up && ((up.type === 'MemberExpression' && k === 'property' && !up.computed) || (up.type === 'Property' && k === 'key' && !up.computed) || (/Definition$/.test(up.type) && k === 'key') || (/^(Labeled|Break|Continue|Import|Export)/.test(up.type)))) && !(up && up.type === 'UnaryExpression' && up.operator === 'typeof')) used.push([n.name, n.loc.start.line]);
    for (const key in n) { if (key === 'loc') continue; const v = n[key]; if (Array.isArray(v)) v.forEach(x => walk(x, key, n)); else if (v && typeof v.type === 'string') walk(v, key, n); }
  })(ast, '', null);
  return used.filter(([name]) => !said.has(name) && !given.has(name));
}
const found = [], dirs = ['.', 'apps', 'db', 'engine', 'tools']; let files = 0;
for (const dir of dirs) for (const f of fs.readdirSync(path.join(__dirname, dir))) if (/\.js$/.test(f) && !/\.page(\..*)?\.js$|\.browser\.js$/.test(f)) { files++;
  for (const [name, line] of unknown(fs.readFileSync(path.join(__dirname, dir, f), 'utf8'), NODE)) found.push(path.join(dir, f) + ':' + line + ' ' + name); }
const CHROME = new Set([...BROWSER, ...'chrome postMessage onmessage CSSStyleSheet Highlight ShadowRoot Worker confirm print'.split(' ')]);      // and what Chrome gives an extension
for (const f of fs.readdirSync(path.join(__dirname, 'extension'))) if (/\.js$/.test(f)) { files++; for (const [name, line] of unknown(fs.readFileSync(path.join(__dirname, 'extension', f), 'utf8'), CHROME, 'module')) found.push('extension/' + f + ':' + line + ' ' + name); }
for (const [name, line] of unknown(pageparts.code(), BROWSER)) { const w = pageparts.where(line); found.push((w ? w.file + ':' + w.line : 'the page') + ' ' + name); }      // (whether it is there when a part runs: page/bring.test.js)
assert.deepStrictEqual([...new Set(found)], [], 'names declared nowhere');
console.log('names: ' + files + ' files and the page, every name declared');
