// find.js: every place in a file where SQL names a column called type, creator, domain or app: of which table, and whether it is a result by itself
'use strict';
const { tokens, scopes, find, COLS, KEY, low, acorn } = require('./read');
const LETTER = { u: 'active_entities', p: 'active_intents', l: 'active_links', c: 'interactions' }, WORDS = { entities: 'u', intents: 'p', links: 'l', interactions: 'c' };
const isText = n => n && (n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string') || (n.type === 'BinaryExpression' && n.operator === '+' && (isText(n.left) || isText(n.right))));
/* the pieces of a text: of the source, and what is put in between */
function pieces(n, src) {
  if (n.type === 'Literal') return typeof n.value === 'string' ? [{ src: src.slice(n.start + 1, n.end - 1), at: n.start + 1, esc: src[n.start] === "'" }] : [{ hole: true, at: n.start, end: n.end, node: n }];
  if (n.type === 'TemplateLiteral') { const out = []; n.quasis.forEach((q, i) => { out.push({ src: src.slice(q.start, q.end), at: q.start, esc: false }); if (n.expressions[i]) out.push({ hole: true, at: n.expressions[i].start, end: n.expressions[i].end, node: n.expressions[i] }); }); return out; }
  if (n.type === 'BinaryExpression' && n.operator === '+' && isText(n)) return [...pieces(n.left, src), ...pieces(n.right, src)];
  return [{ hole: true, at: n.start, end: n.end, node: n }];
}
const SQLISH = /\b(select|from|where|join|and|or|is null|order by|group by|exists|insert into|update|delete|in \(|= any|coalesce|case when|is not|distinct|desc|asc|count\(|max\(|min\()\b|[=<>]|^\s*\w+\.\w+\s*$|::/i;
function analyse(src, file = '') {
  let ast; const opt = { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, locations: true };
  try { ast = acorn.parse(src, opt); } catch (e) { return { file, cannot: e.message, places: [], keys: [] }; }
  const places = [], keys = [], line = at => src.slice(0, at).split('\n').length;
  // a text: read as SQL, with the names an outer question or a word of the code gives its tables
  const text = (n, outer, how) => {
    const parts = pieces(n, src), tk = tokens(parts), { root, own } = scopes(tk); root.outer = outer || null; for (const s of root.sides || []) s.outer = outer || null;
    const sql = how === 'what' || how === 'sql' || SQLISH.test(parts.filter(p => !p.hole).map(p => p.src).join(' '));
    // is a token inside the list of what a question gives, and by itself there?
    const listed = new Array(tk.length).fill(false); { const stack = []; let inList = how === 'what'; for (let i = 0; i < tk.length; i++) { const w = low(tk[i]); if (w === '(') { stack.push(inList); inList = false; continue; } if (w === ')') { inList = stack.length ? stack.pop() : false; continue; } if (w === 'select') { inList = true; continue; } if (['from', 'where', 'union', 'into', 'group', 'order', 'limit', 'having'].includes(w)) { inList = false; } listed[i] = inList; } }
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i]; if (t.t !== 'id' || t.quoted || !COLS.has(t.v)) continue;
      const dot = low(tk[i - 1]) === '.', q = dot ? tk[i - 2] : null; if (low(tk[i + 1]) === '(' && !(tk[i - 1] && ['into'].includes(low(tk[i - 1])))) continue; if (['as'].includes(low(tk[i - 1])) ) continue; if (low(tk[i + 1]) === '.' && !dot) continue;
      if (low(tk[i + 1]) === '=' && low(tk[i + 2]) === '>') continue;      // a named value of a function
      const s = own[i] || root; let table, alias = '', kind = 'bare';
      if (dot && q && q.t === 'id') { alias = q.v; if (alias.toLowerCase() === 'mench') continue; kind = 'named'; table = find(s, alias.toLowerCase()); }
      else if (dot && q && q.t === 'hole') { alias = '${' + src.slice(q.at, q.end) + '}'; kind = 'hole'; const v = q.node; if (v.type === 'Literal' && typeof v.value === 'string') table = find(s, v.value.toLowerCase()); }
      else if (dot) { alias = '?'; }
      else { // without a name: of the one table there is, looked for from the inside out
        if (!sql) continue; for (let k = s; k && !table; k = k.up || k.outer || null) { const real = k.bare; if (real.length === 1 && k.names.size === 1) table = real[0]; else if (real.length > 1 || k.names.size > 1) { table = 'several:' + [...new Set(k.names.values())].join(','); } } }
      const before = low(tk[dot ? i - 3 : i - 1]) || (tk[dot ? i - 3 : i - 1] ? tk[dot ? i - 3 : i - 1].t : ''), after = low(tk[i + 1]) || (tk[i + 1] ? tk[i + 1].t : '');
      let named = true; { let d = 0, o = i; while (o >= 0) { const w = low(tk[o]); if (w === ')') d++; else if (w === '(') { if (!d) break; d--; } o--; } for (let k = s; k; k = k.up) if (k.union) { named = false; break; } else if (k.from) break; if (o >= 0 && before === 'select' && after === 'from') { let c = i; d = 0; while (c < tk.length) { const w = low(tk[c]); if (w === '(') d++; else if (w === ')') { if (!d) break; d--; } c++; } const pre = low(tk[o - 1]), post = low(tk[c + 1]); if (post === 'as' || ['in', 'any', 'all', '=', '<', '>', 'coalesce', 'nullif', 'greatest', 'least', '+', '-', '|'].includes(pre)) named = false; } }
      const alone = listed[i] && ['', 'select', 'distinct', ',', ')'].includes(before) && ['', ',', 'from', ')', 'union', '::'].includes(after) && !(before === '' && how !== 'what' && !listed[i]);
      places.push({ line: line(t.at), at: t.at, end: t.end, col: t.v, alias, kind, table: table || null, out: alone, cast: after === '::' && listed[i], named, how: how || (sql ? 'sql' : 'text'), before, after, near: src.slice(Math.max(n.start, t.at - 60), Math.min(n.end, t.end + 50)).replace(/\n\s*/g, ' ') });
    }
    // what is put in between: a text of its own sees the names that stand where it is put
    for (let i = 0; i < parts.length; i++) if (parts[i].hole) { const at = tk.findIndex(t => t.at >= parts[i].end), k = at < 0 ? (tk.length ? own[tk.length - 1] : root) : own[Math.max(0, tk.findIndex(t => t.at === parts[i].at && t.t === 'hole') >= 0 ? tk.findIndex(t => t.at === parts[i].at && t.t === 'hole') : at)]; walk(parts[i].node, k || root); }
  };
  // a call of one of the words: mench.interactions(q, where, what, order, limit)
  const word = n => {
    const of = WORDS[n.callee.property.name], [q, where, what, order] = n.arguments, names = new Map([[of, LETTER[of]]]), scope = { names, bare: [LETTER[of]], up: null, outer: null };
    const obj = where && where.type === 'ObjectExpression' ? where : null, prop = p => (p.key && (p.key.name !== undefined ? p.key.name : p.key.value));
    if (obj) for (const p of obj.properties) if (p.type === 'Property' && prop(p) === 'with' && p.value.type === 'ObjectExpression') for (const x of p.value.properties) { const a = String(prop(x)).replace('?', ''); names.set(a, LETTER[a[0]]); if (x.value.type === 'Literal' && COLS.has(String(x.value.value).replace(/^\w+\./, ''))) { const v = String(x.value.value), b = v.includes('.') ? v.split('.')[0] : of; keys.push({ line: line(x.value.start), at: x.value.start, end: x.value.end, key: v, table: names.get(b) || LETTER[b[0]], what: 'with' }); } }
    walk(q, null);
    if (obj) for (const p of obj.properties) {
      if (p.type !== 'Property') { keys.push({ line: line(p.start), at: p.start, end: p.end, key: '...', table: LETTER[of], what: 'spread', near: src.slice(p.start, p.end) }); walk(p.argument, scope); continue; }
      const k = String(prop(p)), own = k.lastIndexOf('.') + 1, col = k.slice(own), a = own ? k.slice(0, own - 1) : of;
      if (COLS.has(col)) keys.push({ line: line(p.start), at: p.key.start, end: p.key.end, key: k, table: names.get(a) || LETTER[a[0]], what: 'key', short: !!p.shorthand, literal: p.key.type === 'Literal' });
      if (k === 'if' || k === 'by') { if (isText(p.value)) text(p.value, scope, 'sql'); else walk(p.value, scope); } else walk(p.value, null);
    } else if (where) { if (where.type !== 'Identifier' || true) keys.push({ line: line(where.start), at: where.start, end: where.end, key: '(not written here)', table: LETTER[of], what: 'where', near: src.slice(where.start, where.end).slice(0, 80) }); walk(where, scope); }
    for (const [x, how] of [[what, 'what'], [order, 'sql']]) if (x) { if (isText(x)) text(x, scope, how); else walk(x, scope, how); }
    n.arguments.slice(4).forEach(x => walk(x, null));
  };
  const walk = (n, scope, how) => {
    if (!n || typeof n.type !== 'string') return;
    if (isText(n)) return text(n, scope, how);
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === 'mench' && WORDS[n.callee.property.name] && !n.callee.computed) return word(n);
    for (const k of Object.keys(n)) { if (k === 'loc' || k === 'start' || k === 'end') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, n.type === 'ConditionalExpression' || n.type === 'ArrayExpression' || n.type === 'CallExpression' || n.type === 'LogicalExpression' ? scope : null, how)); else if (v && typeof v.type === 'string') walk(v, ['ConditionalExpression', 'LogicalExpression', 'CallExpression', 'MemberExpression', 'ArrowFunctionExpression', 'BinaryExpression', 'SpreadElement', 'ParenthesizedExpression'].includes(n.type) ? scope : null, how); }
  };
  walk(ast, null);
  return { file, places, keys };
}
module.exports = { analyse, isText, pieces };
if (require.main === module) {
  const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), root = path.resolve(process.argv[2] || '.');
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(f => /\.js$/.test(f) && !/^(extension|web|engine)\//.test(f));
  const all = { sure: [], other: [], not: [], keys: [], cannot: [] };
  for (const f of files) { const src = fs.readFileSync(path.join(root, f), 'utf8'); if (!/\b(type|creator|domain|app)\b/.test(src)) continue; const r = analyse(src, f); if (r.cannot) { all.cannot.push(f + ': ' + r.cannot); continue; }
    for (const p of r.places) { p.file = f; if (p.table === 'interactions') all.sure.push(p); else if (p.table && !/^\?|^several/.test(p.table)) all.other.push(p); else all.not.push(p); } for (const k of r.keys) { k.file = f; all.keys.push(k); } }
  fs.writeFileSync(process.argv[3] || '/tmp/columns.json', JSON.stringify(all));
  console.log('of the interactions: ' + all.sure.length + ' (' + all.sure.filter(p => p.out).length + ' a result by itself); of another table: ' + all.other.length + '; not said by the text: ' + all.not.length + '; keys of the words: ' + all.keys.length + ', of which of the interactions ' + all.keys.filter(k => k.table === 'interactions').length + '; files not read whole: ' + all.cannot.length);
}
