// @ts-check
// The page's code, in parts.
//
// The page is one program: one function that every part of it is written inside, so each part reads the names of every
// other. It is written as many files, so that a file is one subject and can be read whole:
//
//   page/<name>.js              what the whole page shares: the shell, routing, the writing window, lists, small renderers
//   apps/<id>.page.js           one app's own part of the page, named by the id of the app's user (apps/README.md)
//   apps/<id>.page.<part>.js    a further part of the same app
//
// page/order.json lists them all, in the order they are joined. The order matters: a `const` is there for the lines under
// it and not for those above. Joined, with the line that opens the function before them and the line that closes it after,
// they are /app.js as a browser asks for it. Nothing is built ahead and kept: the server joins the parts when the file is
// asked for, and compresses the result once (server.js).
//
// Every part keeps the two spaces its lines began with inside the function, so the joined file is, line for line, what
// the parts say. Until 15 December 2026 all of it was one file, web/app.js.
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
module.exports = { OPEN, CLOSE, files, read, code, parts, where };

if (require.main === module) {
  const arg = process.argv[2] || '', all = parts();
  if (/^\d+$/.test(arg)) { const w = where(Number(arg)); console.log(w ? w.file + ':' + w.line : 'Line ' + arg + ' is not in a part: the code has ' + (all.reduce((n, p) => n + p.lines, 0) + 2) + ' lines, and its first and last only open and close the function.'); }
  else if (arg) { let found = 0; for (const p of all) p.src.split('\n').forEach((l, i) => { if (l.includes(arg)) { found++; console.log(p.file + ':' + (i + 1) + ': ' + l.trim().slice(0, 140)); } }); if (!found) console.log('No part says ' + arg + '.'); }
  else { for (const p of all) console.log(String(p.line).padStart(6) + '  ' + String(p.lines).padStart(5) + ' lines  ' + p.file); console.log(all.length + ' parts, ' + (all.reduce((n, p) => n + p.lines, 0) + 2) + ' lines joined'); }
}
