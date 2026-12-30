// one copy of the code in the new words: names by what they stand for, strings by what they are, comments as prose
const fs = require('fs'), path = require('path'); const { files, tokens, root } = require('./tok.js'), { analyse, units, where, OPTS, acorn } = require('./scope.js'), R = require('./rules.js'), P = require('./prose.js');
const OUT = process.env.OUT || root, edits = new Map(), put = (f, a, b, text) => { if (!edits.has(f)) edits.set(f, []); edits.get(f).push([a, b, text]); }, done = { names: 0, strings: 0, comments: 0 };
const around = (src, a, b) => src.slice(Math.max(0, a - 60), a) + '⟪' + src.slice(a, b) + '⟫' + src.slice(b, b + 40);
const HIST = 'apps/3445693.page.js', isLg = (n, f) => f === HIST && /^(lg(t?$|[A-Z])|LG_)/.test(n), LGW = w => R.LG(w).replace(/^lg(f|bar|panel|note|open|entities|intents|total|rd|t)$/, 'hs$1');
const srcs = new Map(), read = f => { if (!srcs.has(f)) srcs.set(f, fs.readFileSync(path.join(root, f), 'utf8')); return srcs.get(f); };
const to = (n, f, a, b) => { const x = isLg(n, f) ? R.LG(n) : n; return R.name(isLg(n, f) && !/chain/i.test(x) ? x : n, f, around(read(f), a, b)); };
const fixLg = (n, f, made) => (isLg(n, f) ? LGW(made) : made);
/* ---------- names ---------- */
for (const u of units()) {
  const mod = /^extension\//.test(u.name); let ast; try { ast = acorn.parse(u.src, { ...OPTS, sourceType: mod ? 'module' : 'script' }); } catch (e) { console.error('PARSE', u.name, e.message); process.exit(1); }
  const { all, free } = analyse(ast), names = new Map(), want = (n, f) => R.W.test(n) || isLg(n, f);
  for (const b of all) { const at = where(u, b.node.start); if (!want(b.name, at.file)) continue; const made = fixLg(b.name, at.file, to(b.name, at.file, at.at, at.at + b.name.length)); for (const r of b.refs) names.set(r.start, made); }
  for (const [n, ids] of free) for (const id of ids) if (want(n, where(u, id.start).file)) names.set(id.start, n);
  const prop = k => { const at = where(u, k.start); return want(k.name, at.file) ? fixLg(k.name, at.file, to(k.name, at.file, at.at, at.at + k.name.length)) : k.name; };
  const seen = new Set(), rename = (id, made) => { if (seen.has(id.start)) return; seen.add(id.start); if (made === id.name) return; const at = where(u, id.start); put(at.file, at.at, at.at + id.name.length, made); done.names++; };
  (function walk(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(walk); return; } if (!n.type) return;
    if (n.type === 'Property' && !n.computed && n.key.type === 'Identifier') { const k = prop(n.key);
      if (n.shorthand) { const v = n.value.type === 'AssignmentPattern' ? n.value.left : n.value, vt = names.has(v.start) ? names.get(v.start) : v.name; if (seen.has(v.start)) return; seen.add(v.start); if (k !== n.key.name || vt !== v.name) { const at = where(u, v.start); put(at.file, at.at, at.at + v.name.length, k === vt ? k : k + ': ' + vt); done.names++; } if (n.value.type === 'AssignmentPattern') walk(n.value.right); return; }
      rename(n.key, k); walk(n.value); return; }
    if ((n.type === 'MethodDefinition' || n.type === 'PropertyDefinition') && !n.computed) { rename(n.key, prop(n.key)); walk(n.value); return; }
    if (n.type === 'MemberExpression') { walk(n.object); if (n.computed) walk(n.property); else if (n.property.type === 'Identifier') rename(n.property, prop(n.property)); return; }
    if (n.type === 'Identifier') { if (names.has(n.start)) rename(n, names.get(n.start)); return; }
    for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k]); })(ast);
}
/* ---------- strings, templates and patterns ---------- */
const SQL = /\bmench\.\w|\bSELECT\b|\bWHERE\b|\bJOIN\b|\bEXISTS\b|\bc\.\w+|\bv\.voids\b|\bp_voids\b|\$\d::|\bAS \w+|CREATE |ORDER BY|IS (NOT )?NULL/;
const sql = (s, f) => s.replace(/\bmench\.chains_id_seq/g, 'mench.interactions_id_seq').replace(/\bmench\.chains_(?=\$|\\)/g, 'mench.interactions_').replace(/\bmench\.ledger\b/g, 'mench.ledger').replace(/(?<![\w$])(?:[A-Za-z_$][\w$]*)(?![\w$])/g, (w, i) => {
  if (!R.W.test(w)) return w; if (w === 'void') return s[i - 1] === ':' ? 'removal' : w;
  if (/^chains_/.test(w)) return w.replace(/^chains_/, 'interactions_'); if (/^p_voids$/.test(w)) return 'p_replaces'; if (w === 'chains0') return 'interactions0';
  if (w === 'chain' || w === 'ledger' || w === 'Ledger' || w === 'Chain' || w === 'voided') return w; return R.name(w, f, ''); });
// a list of columns, as a question names them
const COLS = /^['"`]?(?:[\w.$]+(?: AS "?\w+"?)?)(?:, ?[\w.$]+(?: AS "?\w+"?)?)+['"`]?$/;
const PATHS = [[/^(['"`])((?:\.{1,2}\/)*)ledger\1$/, '$1$2interactions$1'], [/^(['"`])((?:\.{1,2}\/)*)ledgerorder\1$/, '$1$2listorder$1']];
const VIEW = /^(page\/|apps\/[0-9]+\.page)/;
function string(v, f, src, x) {
  const before = src.slice(Math.max(0, x.start - 90), x.start), bare = v.slice(1, -1), q = v[0];
  if (/\brequire\($/.test(before) || /\bfrom $/.test(before)) for (const [a, b] of PATHS) if (a.test(v)) return v.replace(a, b);
  if (/^['"]Say[A-Z0-9]/.test(v)) return v;                                                      // the handle of a text
  if (q === '"' && /\b[THMS]x\('[A-Za-z0-9]*', $/.test(before)) return v;                       // a text of the site: by hand
  if (x.kind !== 'template' && bare === 'ledger') return q + (f === 'server.js' ? 'numbers' : 'history') + q;
  if (x.kind !== 'template' && bare === 'void') return f === 'pageparts.js' ? v : q + 'removal' + q;
  if (x.kind !== 'template' && bare === 'voided') return q + 'archived' + q;
  if (x.kind !== 'template' && /^[@#]?[A-Za-z_$][\w$]*$/.test(bare)) { const s = /^[@#]/.test(bare) ? bare[0] : '', w = s ? bare.slice(1) : bare; if (s === '#' && Object.hasOwn(R.TAGS, w)) return q + s + R.TAGS[w] + q; return q + s + (w.startsWith('lg') && f === HIST || (f === 'tools/words.js' && /^lg/.test(w)) ? LGW(w) : R.name(w, f, around(src, x.start, x.end))) + q; }
  let s = v.replace(/\bmench\\\.chains\b/g, 'mench\\.interactions').replace(/\bledger\\\.json\b/g, 'numbers\\.json').replace(/\bledger\\\.js\b/g, 'interactions\\.js').replace(/\.voids\b/g, '.replaces').replace(/^(['"`])\/ledger\?/, '$1/history?').replace(/\.\/tools\/ledger\b/g, './tools/interactions').replace(/^(['"])ledger: /, '$1interactions: ').replace(/^"ledger'\);/, "\"interactions');");
  if (SQL.test(s) || COLS.test(s)) s = sql(s, f);
  if (VIEW.test(f) || /\.test\.js$/.test(f)) s = s.replace(/\bdata-chain\b/g, 'data-interaction').replace(/\bdetails\.chain\b/g, 'details.interaction').replace(/(class="[^"]*?)\bchain\b/g, '$1interaction').replace(/\bchainrest\b/g, 'interactionrest').replace(/id="chains"/g, 'id="interactions"').replace(/name="chain"/g, 'name="interaction"');
  if (f === HIST) s = s.replace(/\blg(f|bar|panel|note|open|entities|intents|total|rd|t)\b/g, 'hs$1').replace(/\blsum\b/g, 'hssum');
  s = P.CODE.reduce((t, [a, b]) => t.replace(a, b), P.births(s));
  s = s.replace(/\bchains\b(?=\s*[:,}])/g, m => (/\{[^}]*$/.test(s) ? 'interactions' : m));
  if (/\b(ledger|chains?|void(s|ed|ing)?)\b/i.test(s.replace(/\bvoid(?= [\w(])/g, ''))) { const had = P.open.length; s = P.prose(s, f); P.open.length = had; said.push(f + ': ' + v.slice(0, 200).replace(/\s+/g, ' ') + '\n      → ' + s.slice(0, 220).replace(/\s+/g, ' ')); }
  return s;
}
const said = [];
// the lines of one remark, each a comment of its own to a parser, are one text: a phrase may go on from one to the next
const joined = (src, list) => { const out = []; for (const x of list) { const l = out[out.length - 1]; if (x.kind === 'comment' && !x.block && l && l.kind === 'comment' && !l.block && /^[ \t]*\r?\n[ \t]*$/.test(src.slice(l.end, x.start))) { l.end = x.end; l.value = src.slice(l.start + 2, l.end); } else out.push({ ...x }); } return out; };
for (const f of files) { const src = read(f); for (const x of joined(src, tokens(src, f))) { if (x.kind === 'name') continue;
    if (f === 'words.test.js' && /says user, post, note, source|a user and a source are an entity|users\?\|posts\?/.test(x.value)) continue;      // the one list of the words no text says
    if (x.kind === 'comment') { if (!/chain|ledger|void|ActiveRecords/i.test(x.value)) continue; const made = P.prose(x.value, f); if (made !== x.value) { put(f, x.start, x.end, src.slice(x.start, x.start + 2) + made + (x.block ? '*/' : '')); done.comments++; } continue; }
    if (!R.W.test(x.value) && !(f === HIST && /\blg|lsum/.test(x.value)) && !(f === 'tools/words.js' && /'lg/.test(x.value))) continue;
    const made = string(x.value, f, src, x); if (made !== x.value) { put(f, x.start, x.end, made); done.strings++; } } }
/* ---------- written ---------- */
let n = 0; for (const [f, list] of edits) { let s = read(f); list.sort((a, b) => b[0] - a[0]); for (let i = 1; i < list.length; i++) if (list[i][1] > list[i - 1][0]) console.error('OVERLAP', f, list[i], list[i - 1]); for (const [a, b, t] of list) s = s.slice(0, a) + t + s.slice(b); fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); n++; }

console.log(n, 'files', done, 'names without a rule:', new Set(R.unknown).size, 'left in prose:', P.open.length, 'said:', said.length);
