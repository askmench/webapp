// read.js: finds in a file every place where SQL names a column called type, creator, domain or app, and says of which table it is, as far as the text tells.
//   require('./read')(source) → { places: [{ at, end, col, alias, table, kind, out, text }], words: [...] }
'use strict';
const path = require('path'), acorn = require(process.env.ACORN || path.join(process.cwd(), 'node_modules', 'acorn'));
const COLS = new Set(['type', 'creator', 'domain', 'app']), TABLES = new Set(['interactions', 'active_links', 'active_entities', 'active_intents', 'links', 'entities', 'intents']);
const KEY = new Set('select from where and or not in is null on join left right inner outer full cross lateral group order by having limit offset union all except intersect distinct as case when then else end exists any between like ilike similar to asc desc nulls first last with recursive values insert into update set delete returning for no key share of only using natural over partition window filter within row rows range preceding following current unbounded materialized conflict do nothing default true false array cast at time zone interval ordinality collate escape isnull notnull some tablesample fetch next skip locked'.split(' '));
/* a text of the source as SQL sees it: pieces of the source, and holes. → tokens { t: 'id'|'str'|'num'|'p'|'hole', v, at, end, hole } */
function tokens(parts) {
  const out = []; let quote = null;      // (a quoted text may go on over a hole)
  for (const p of parts) {
    if (p.hole) { if (!quote) out.push({ t: 'hole', v: '', at: p.at, end: p.end, node: p.node }); continue; }
    const s = p.src, esc = p.esc; let i = 0;
    while (i < s.length) {
      const at = p.at + i;
      if (quote) { const j = s.indexOf(quote, i); if (j < 0) { i = s.length; break; } i = j + quote.length; if (quote === "'" && s[i] === "'") { i++; continue; } if (quote === "\\'" && s.startsWith("\\'", i)) { i += 2; continue; } quote = null; continue; }
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (s.startsWith('\\n', i) || s.startsWith('\\t', i)) { i += 2; continue; }
      if (s.startsWith('--', i)) { const j = s.indexOf('\n', i); i = j < 0 ? s.length : j; continue; }
      if (s.startsWith('/*', i)) { const j = s.indexOf('*/', i); i = j < 0 ? s.length : j + 2; continue; }
      if (esc && s.startsWith("\\'", i)) { quote = "\\'"; i += 2; out.push({ t: 'str', v: '', at, end: at }); continue; }
      if (ch === "'") { quote = "'"; i++; out.push({ t: 'str', v: '', at, end: at }); continue; }
      if (ch === '"') { const j = s.indexOf('"', i + 1); if (j < 0) { i++; continue; } out.push({ t: 'id', v: s.slice(i + 1, j), at, end: p.at + j + 1, quoted: true }); i = j + 1; continue; }
      const m = /^[A-Za-z_]\w*/.exec(s.slice(i)); if (m) { out.push({ t: 'id', v: m[0], at, end: at + m[0].length }); i += m[0].length; continue; }
      const n = /^\d+(\.\d+)?/.exec(s.slice(i)); if (n) { out.push({ t: 'num', v: n[0], at, end: at + n[0].length }); i += n[0].length; continue; }
      if (s.startsWith('::', i)) { out.push({ t: 'p', v: '::', at, end: at + 2 }); i += 2; continue; }
      if (ch === '$' && /^\$\d+/.test(s.slice(i))) { const k = /^\$\d+/.exec(s.slice(i))[0]; out.push({ t: 'num', v: k, at, end: at + k.length }); i += k.length; continue; }
      if (ch === ':' && /^:[A-Za-z_]\w*/.test(s.slice(i))) { const k = /^:[A-Za-z_]\w*/.exec(s.slice(i))[0]; out.push({ t: 'num', v: k, at, end: at + k.length }); i += k.length; continue; }
      out.push({ t: 'p', v: ch, at, end: at + 1 }); i++;
    }
  }
  return out;
}
const low = x => (x && x.t === 'id' && !x.quoted ? x.v.toLowerCase() : x && x.t === 'p' ? x.v : '');
/* the questions in a run of tokens, one inside the other: each knows the names it gives its tables. */
function scopes(tk) {
  const root = { from: 0, to: tk.length, up: null, names: new Map(), bare: [], kids: [], select: false }; let at = root; const stack = [];
  const own = new Array(tk.length);
  for (let i = 0; i < tk.length; i++) {
    const w = low(tk[i]);
    if (w === '(') { const k = { from: i, to: tk.length, up: at, names: new Map(), bare: [], kids: [], select: false }; at.kids.push(k); stack.push(at); at = k; own[i] = k; continue; }
    if (w === ')') { own[i] = at; at.to = i; if (stack.length) at = stack.pop(); continue; }
    if (['union', 'except', 'intersect'].includes(w) && at.select) {      // the next question beside this one: names of its own
      const k = { from: i, to: tk.length, up: at.union ? at.up : at.up, names: new Map(), bare: [], kids: [], select: false, union: true, first: at }; at.to = i; (at.up ? at.up.kids : (root.sides = root.sides || [])).push(k); at = k; own[i] = k; continue; }
    if (w === 'select') at.select = true;
    own[i] = at;
    // a table, and the name it is given
    if (['from', 'join', ',', 'into', 'update', 'only'].includes(w) || (w === 'lateral')) {
      let j = i + 1; if (low(tk[j]) === 'only') j++; if (low(tk[j]) === 'lateral') continue;
      let table = null, end = j;
      if (low(tk[j]) === 'mench' && low(tk[j + 1]) === '.' && tk[j + 2] && tk[j + 2].t === 'id') { const n = tk[j + 2].v.toLowerCase(); if (low(tk[j + 3]) === '(' && !(w === 'into')) table = null; else { table = n; end = j + 3; } }
      else if (tk[j] && tk[j].t === 'id' && !KEY.has(low(tk[j])) && w !== ',' && low(tk[j + 1]) !== '(' && low(tk[j + 1]) !== '.') { table = '?' + tk[j].v; end = j + 1; }      // a question named before (WITH), or a temporary table
      if (table) { let a = tk[end], name = null; if (low(a) === 'as') a = tk[end + 1]; if (a && a.t === 'id' && !KEY.has(low(a))) name = a.v; at.names.set((name || table.replace('?', '')).toLowerCase(), table); at.bare.push(table); }
    }
    // a question or a function in FROM, by the name it is given: ( … ) x, unnest(…) x
    if (w === ')' || false) { /* handled below */ }
  }
  // what is read from a question in brackets, or a function, has a name that is no table of Mench: it hides one of an outer question
  const lists = new Array(tk.length).fill(false); { const st = []; let on = false; for (let i = 0; i < tk.length; i++) { const w = low(tk[i]); lists[i] = on; if (w === '(') { st.push(on); on = false; } else if (w === ')') { on = st.length ? st.pop() : false; lists[i] = on; } else if (['from', 'join', 'using'].includes(w)) on = true; else if (['where', 'group', 'order', 'limit', 'having', 'union', 'select', 'on', 'set', 'values', 'returning'].includes(w)) on = false; } }
  for (let i = 1; i < tk.length; i++) if (low(tk[i - 1]) === ')' && lists[i - 1]) { let j = i; if (low(tk[j]) === 'with' && low(tk[j + 1]) === 'ordinality') j += 2; if (low(tk[j]) === 'as') j++; const a = tk[j]; if (a && a.t === 'id' && !KEY.has(low(a)) && own[j]) { const s = own[j]; if (!s.names.has(a.v.toLowerCase())) s.names.set(a.v.toLowerCase(), '(' ); } }
  return { root, own };
}
const find = (s, name) => { for (let k = s; k; k = k.up || (k.outer || null)) { const t = k.names.get(name); if (t) return t; } return null; };
module.exports = { tokens, scopes, find, COLS, TABLES, KEY, low, acorn };
