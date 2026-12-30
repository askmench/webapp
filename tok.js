// every token of the repo's JS with its kind: { file, kind: name|string|template|regexp|comment, value, start, end, prev, next }
const fs = require('fs'), path = require('path'), acorn = require(process.env.ACORN);
const root = process.env.ROOT;
const files = require('child_process').execSync('git ls-files "*.js"', { cwd: root, encoding: 'utf8' }).trim().split('\n');
function tokens(src, file) {
  const out = [], comments = [];
  // page parts are statements inside one function (await/return at top level allowed)
  const opts = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true, onComment: (block, text, start, end) => comments.push({ kind: 'comment', block, value: text, start, end }) };
  let t; try { t = [...acorn.tokenizer(src, opts)]; } catch (e) { console.error('TOK', file, e.message); return null; }
  for (let i = 0; i < t.length; i++) { const k = t[i].type.label; const kind = k === 'name' || t[i].type.keyword ? 'name' : k === 'string' ? 'string' : k === 'template' ? 'template' : k === 'regexp' ? 'regexp' : null;
    if (kind) out.push({ kind, value: src.slice(t[i].start, t[i].end), start: t[i].start, end: t[i].end, prev: t[i - 1] ? src.slice(t[i - 1].start, t[i - 1].end).slice(0, 40) : '', next: t[i + 1] ? src.slice(t[i + 1].start, t[i + 1].end).slice(0, 40) : '' }); }
  return [...out, ...comments].sort((a, b) => a.start - b.start);
}
module.exports = { files, tokens, root };
if (require.main === module) {
  const W = /users?|posts?|notes?|sources?/i, by = {};
  let bad = 0;
  for (const f of files) { const src = fs.readFileSync(path.join(root, f), 'utf8'), t = tokens(src, f); if (!t) { bad++; continue; }
    for (const x of t) if (W.test(x.value)) { by[x.kind] = (by[x.kind] || 0) + 1; } }
  console.log({ files: files.length, bad, by });
}
