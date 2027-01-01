// https://mench.com/@3904955 Mench Tests
// Every name a file uses is declared: in it, or by what runs it. A function taken out while something still calls it, or a name spelled
// otherwise, fails here and not in front of whoever presses the button. Run: node names.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { acorn, names } = require('./tools/names'), pageparts = require('./pageparts');
if (!acorn) { console.log('names: not read (no parser here: npm install brings acorn)'); process.exit(0); }
const NODE = new Set([...Object.getOwnPropertyNames(globalThis), 'require', 'module', 'exports', '__dirname', '__filename', 'arguments', 'undefined']);
// what a browser gives a page, as far as the page uses it
const BROWSER = new Set([...Object.getOwnPropertyNames(globalThis), 'arguments', 'undefined', ...`window document navigator location history localStorage sessionStorage caches screen getSelection matchMedia alert self
  requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback scrollTo scrollBy innerWidth innerHeight scrollX scrollY pageYOffset devicePixelRatio visualViewport getComputedStyle addEventListener removeEventListener
  Image Audio Option Node NodeFilter Element HTMLElement HTMLInputElement HTMLTextAreaElement HTMLDialogElement HTMLAnchorElement Range Selection DOMParser MutationObserver ResizeObserver IntersectionObserver CSS FileReader DataTransfer
  MediaRecorder MediaStream AudioContext webkitAudioContext OfflineAudioContext SpeechRecognition webkitSpeechRecognition speechSynthesis SpeechSynthesisUtterance XMLHttpRequest KeyboardEvent MouseEvent PointerEvent InputEvent ClipboardItem
  Notification createImageBitmap OffscreenCanvas Path2D EventSource isSecureContext closed parent top opener origin crypto indexedDB PasswordCredential PublicKeyCredential CloseWatcher`.split(/\s+/)]);
// (a name is declared where it can be seen from: one that another function of the file has is not)
const unknown = (src, given, sourceType) => { const { has, says } = names(src, sourceType); return [...says].filter(([name]) => !has.has(name) && !given.has(name)).map(([name, { line }]) => [name, line]); };
const found = [], dirs = ['.', 'apps', 'db', 'engine', 'tools']; let files = 0;
for (const dir of dirs) for (const f of fs.readdirSync(path.join(__dirname, dir))) if (/\.js$/.test(f) && !/\.page(\..*)?\.js$|\.browser\.js$/.test(f)) { files++;
  for (const [name, line] of unknown(fs.readFileSync(path.join(__dirname, dir, f), 'utf8'), NODE)) found.push(path.join(dir, f) + ':' + line + ' ' + name); }
const CHROME = new Set([...BROWSER, ...'chrome postMessage onmessage CSSStyleSheet Highlight ShadowRoot Worker confirm print'.split(' ')]);      // and what Chrome gives an extension
for (const f of fs.readdirSync(path.join(__dirname, 'extension'))) if (/\.js$/.test(f)) { files++; for (const [name, line] of unknown(fs.readFileSync(path.join(__dirname, 'extension', f), 'utf8'), CHROME, 'module')) found.push('extension/' + f + ':' + line + ' ' + name); }
for (const [name, line] of unknown(pageparts.code(), BROWSER)) { const w = pageparts.where(line); found.push((w ? w.file + ':' + w.line : 'the page') + ' ' + name); }      // (whether it is there when a part runs: page/bring.test.js)
assert.deepStrictEqual([...new Set(found)], [], 'names declared nowhere');
console.log('names: ' + files + ' files and the page, every name declared');
