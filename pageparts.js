// @ts-check
// The page's code, in parts.
//
// The page is one program: one function that every part of it is written inside, so each part reads the names of every
// other. It is written as many files, so that a file is one subject and can be read whole:
//
//   page/<name>.js              what the whole page shares: the shell, routing, the writing window, lists, small renderers
//   apps/<id>.page.js           one app's own part of the page, named by the id of the app's entity (apps/README.md)
//   apps/<id>.page.<part>.js    a further part of the same app
//
// page/order.json lists them all, in the order they are joined. The order matters: a `const` is there for the lines under
// it and not for those above. Joined, with the line that opens the function before them and the line that closes it after,
// they are /app.js. Nothing is built ahead: the server joins the parts when the file is first asked for, leaves out what only
// a reader of the code needs (its comments and the spaces its lines begin with), and compresses the result once (server.js).
//
// Every part keeps the two spaces its lines began with inside the function, and what is sent keeps every line where it was,
// so a line of /app.js is a line of a part.
//
//   node pageparts.js              the parts in order, with the lines each holds
//   node pageparts.js 5321         the part line 5321 of /app.js is written in (the line a browser's error names)
//   node pageparts.js agoWords     the parts that say this name, with the line of each
'use strict';
const fs = require('fs'), path = require('path');
const OPEN = '(() => {\n', CLOSE = '})();\n';

// The parts, in the order they are joined: paths from the repository's root.
const files = (root = __dirname) => JSON.parse(fs.readFileSync(path.join(root, 'page', 'order.json'), 'utf8'));
// One part, as it is written.
const read = (file, root = __dirname) => fs.readFileSync(path.join(root, file), 'utf8');
// The whole of the page's code, as /app.js is sent.
const code = (root = __dirname) => OPEN + files(root).map(f => read(f, root)).join('') + CLOSE;
// The parts with where each begins in the joined code: [{ file, src, at, line, lines }]. `at` counts characters, `line`
// counts from 1; the line that opens the function is the first.
function parts(root = __dirname) {
  let at = OPEN.length, line = 2;
  return files(root).map(file => { const src = read(file, root), lines = src.split('\n').length - 1, part = { file, src, at, line, lines }; at += src.length; line += lines; return part; });
}
// The part a line of the joined code is written in, and its line there: { file, line }. Null for the two lines that open
// and close the function, and for a line the code does not have.
function where(line, root = __dirname) {
  for (const p of parts(root)) if (line >= p.line && line < p.line + p.lines) return { file: p.file, line: line - p.line + 1 };
  return null;
}
// JavaScript without its comments, and without the spaces its lines begin and end with. Every line stays where it was. The
// pieces a program is read in: a space, a comment, a string, a pattern, a word, and any other sign. A slash opens a pattern
// where a value may begin, and divides after one. The text of a template is left as it is; what stands in its ${} is code.
// (pageparts.test.js holds it to the page's code: the same tokens, on the same lines.)
const PIECE = /([ \t\r]+)|(\n)|(\/\/[^\n]*)|(\/\*[^]*?\*\/)|('(?:[^'\\\n]|\\[^])*'|"(?:[^"\\\n]|\\[^])*")|([\w$\u0080-\uffff]+)|(\/(?:[^\/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/\w*)|([^])/y;
const BEFORE_VALUE = new Set(['return', 'typeof', 'case', 'in', 'of', 'do', 'else', 'void', 'delete', 'instanceof', 'new', 'throw', 'yield', 'await']);
/** @param {string} src */
function bare(src) {
  const out = /** @type {string[]} */ ([]), open = /** @type {number[]} */ ([]);      // open: the templates this place is inside of, and how many { stand open in the ${} of each
  let i = 0, gap = false, fresh = true, value = false, dot = false;      // a space not written yet; at the start of a line; a value has just ended; a point has
  const put = (/** @type {string} */ text, /** @type {boolean} */ ends) => { if (gap && !fresh) out.push(' '); out.push(text); gap = fresh = false; value = ends; dot = text === '.'; };
  const lines = (/** @type {number} */ n) => { out.push('\n'.repeat(n)); gap = false; fresh = true; };
  // the text of a template, from \` or from the } that ends a ${}, to the next ${ or its end
  const template = (/** @type {string} */ sign) => { const m = /(?:[^\\`$]|\\[^]|\$(?!\{))*(?:`|\$\{)/y; m.lastIndex = i; const t = m.exec(src); if (!t) throw new Error('a template of the page does not end'); i = m.lastIndex; const ends = t[0].endsWith('`'); if (ends) open.pop(); put(sign + t[0], ends); };
  while (i < src.length) {
    PIECE.lastIndex = i; let m = /** @type {RegExpExecArray} */ (PIECE.exec(src)), text = m[0];
    if (m[7] && value) { text = '/'; PIECE.lastIndex = i + 1; }      // it divides
    i = PIECE.lastIndex;
    if (m[1]) gap = true;
    else if (m[2]) lines(1);
    else if (m[3]) continue;
    else if (m[4]) { const n = text.split('\n').length - 1; if (n) lines(n); else gap = true; }
    else if (m[5]) put(text, true);
    else if (m[6]) put(text, dot || !BEFORE_VALUE.has(text));
    else if (m[7]) put(text, text !== '/');
    else if (text === '`') { open.push(0); template(text); }
    else if (text === '}' && open.length && open[open.length - 1] === 0) template(text);
    else { if (open.length) open[open.length - 1] += text === '{' ? 1 : text === '}' ? -1 : 0; put(text, text === ')' || text === ']' || text === '}'); }
  }
  return out.join('');
}
// A stylesheet without its comments and the spaces around its rules
const bareCss = (/** @type {string} */ css) => css.replace(/("(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*')|\/\*[^]*?\*\//g, (all, text) => text || '').replace(/\s*\n\s*/g, '\n').replace(/^\n/, '');
// What a browser is sent, made once: the parts do not change under a server that runs (on a development copy they do)
let held = /** @type {Buffer | null} */ (null);
const sent = () => (held && !process.env.MENCH_DEV ? held : (held = Buffer.from(bare(code()))));
module.exports = { OPEN, CLOSE, files, read, code, bare, bareCss, sent, parts, where };

if (require.main === module) {
  const arg = process.argv[2] || '', all = parts();
  if (/^\d+$/.test(arg)) { const w = where(Number(arg)); console.log(w ? w.file + ':' + w.line : 'Line ' + arg + ' is not in a part: the code has ' + (all.reduce((n, p) => n + p.lines, 0) + 2) + ' lines, and its first and last only open and close the function.'); }
  else if (arg) { let found = 0; for (const p of all) p.src.split('\n').forEach((l, i) => { if (l.includes(arg)) { found++; console.log(p.file + ':' + (i + 1) + ': ' + l.trim().slice(0, 140)); } }); if (!found) console.log('No part says ' + arg + '.'); }
  else { for (const p of all) console.log(String(p.line).padStart(6) + '  ' + String(p.lines).padStart(5) + ' lines  ' + p.file); console.log(all.length + ' parts, ' + (all.reduce((n, p) => n + p.lines, 0) + 2) + ' lines joined'); }
}
