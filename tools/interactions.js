// @ts-check
// https://mench.com/@4341 Interactions
// Every module reads what Mench holds, and writes on it, in the same few words (../interactions.js). This finds a question, or an interaction that is written, that
// is still said in SQL and that those words can say.
// What Mench is, in full: https://mench.com/about
//
//   node tools/interactions.js             what is still written out and interactions.js can say, each with its line, and an error where there is any
//   node tools/interactions.js --write     say it with interactions.js, in place (but in the files named after it). After a merge that met main in a question: keep your own side, and run this
//   node tools/interactions.js --rest      what it cannot say, and why: joined by more than who or what a link ties, put together from pieces. Those stay in SQL
//
// A question it can say reads one table, or a table and what its columns name (JOIN mench.active_entities u ON u.id = l.entity_out), where a row of plain
// conditions all hold. It reads the source with acorn, a development package of this project. Run twice, it changes nothing the second time.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), LETTER = /** @type {Record<string, string>} */ ({ entities: 'u', intents: 'p', links: 'l', interactions: 'c' });
const HOLE = /\u0001(\d+)\u0002/g, COL = '(?:(\\w+)\\.)?(\\w+)', VAL = '(\\$\\d+|\\u0001\\d+\\u0002|-?\\d+|\'(?:[^\']|\'\')*\')(?:::\\w+(?:\\[\\])?)?';
const COLUMNS = new Set(['id', 'version', 'handle', 'name', 'cover', 'bio', 'hashtag', 'body', 'entity_in', 'entity_out', 'intent_in', 'intent_out', 'num', 'value', 'time', 'entity_domain', 'entity_creator', 'entity_type', 'entity_app', 'replaces']);
class No extends Error {}
const no = /** @param {string} why @returns {never} */ why => { throw new No(why); };

/** the files of the server: what a question is asked in */
function files() {
  const js = /** @param {string} d */ d => fs.readdirSync(path.join(ROOT, d)).filter(f => /\.js$/.test(f) && !/\.test\.js$|\.page\.|\.menus\.js$|\.browser\.js$/.test(f)).map(f => path.join(d, f));
  return [...js('.'), ...js('apps')].filter(f => f !== 'interactions.js').sort();
}

/* ---------- a statement, read ---------- */
/** what stands at the top of a text, outside brackets and quotes: the places of these words @param {string} t @param {RegExp} re */
function tops(t, re) {
  const out = []; let deep = 0, cases = 0;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]; if (ch === "'" || ch === '"') { i = t.indexOf(ch, i + 1); if (i < 0) break; continue; }
    const w = i === 0 || /\W/.test(t[i - 1]) ? /^(CASE|END)\b/i.exec(t.slice(i, i + 5)) : null;
    if (w && /case/i.test(w[1])) { cases++; deep++; } else if (w && cases) { cases--; deep--; } else if (ch === '(' || ch === '[') deep++; else if (ch === ')' || ch === ']') deep--;
    else if (!deep && (i === 0 || /\W/.test(t[i - 1]))) { re.lastIndex = i; const m = re.exec(t); if (m) { out.push({ at: i, end: i + m[0].length, word: m[0].toUpperCase().replace(/\s+/g, ' ') }); i += m[0].length - 1; } }
  }
  return out;
}
/** @param {string} t @param {RegExp} re */
const split = (t, re) => { const cuts = tops(t, re), out = []; let from = 0; for (const c of cuts) { out.push(t.slice(from, c.at)); from = c.end; } out.push(t.slice(from)); return out.map(x => x.trim()); };
const bared = /** @param {string} t */ t => { let s = t.trim(); while (s.startsWith('(') && s.endsWith(')')) { let deep = 0, whole = true; for (let i = 0; i < s.length - 1; i++) { if (s[i] === '(') deep++; else if (s[i] === ')') deep--; if (!deep) { whole = false; break; } } if (!whole) break; s = s.slice(1, -1).trim(); } return s; };

/** A statement in the words of interactions.js, or why it cannot be said in them (No). `holes`: the source of each ${…} in it; `args`: of each value it is sent with
    @param {string} sql @param {string[]} holes @param {string[] | null} args
    @param {(hole: string) => string} [bare] which table a hole keeps to links that name no intent, by its letter @param {(hole: string) => boolean} [valued] whether a hole is a value, and no piece of SQL
    @param {(hole: string) => boolean} [numbered] whether what a hole says names a value of the question by its number
    @param {(hole: string, names: string[]) => boolean} [silent] whether what a hole says is known, and names no table that goes by one of these */
function read(sql, holes, args, bare = () => '', valued = () => true, numbered = () => false, silent = () => false) {
  const t = sql.replace(/'(?:[^']|'')*'|\s+/g, x => (x[0] === "'" ? x : ' ')).trim(); if (!/^SELECT\b/i.test(t)) no('not a reading of a table'); if (/--|\/\*/.test(sql.replace(/'(?:[^']|'')*'/g, ''))) no('a note inside it');
  const numbers = new Set([...(t + ' ' + holes.join(' ')).matchAll(/\$(\d+)/g)].map(m => Number(m[1])));
  /** a question by its parts @param {string} t @param {string[]} has the words it may be made of, in their order @param {string} why */
  const cut = (t, has, why) => { const parts = tops(t, /(?:FROM|WHERE|GROUP BY|ORDER BY|LIMIT|HAVING|UNION|OFFSET|FOR UPDATE|FOR SHARE|INTERSECT|EXCEPT|WINDOW)\b/iy), words = parts.map(p => p.word); if (words.join(' ') !== has.filter(w => words.includes(w)).join(' ') || !words.includes('FROM')) no(why);
    return { words, what: t.slice(6, parts[0].at).trim(), at: /** @param {string} w */ w => { const i = words.indexOf(w); return i < 0 ? '' : t.slice(parts[i].end, i + 1 < parts.length ? parts[i + 1].at : t.length).trim(); } }; };
  const { words, what: asks, at } = cut(t, ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET'], 'not one plain question');
  const value = /** @param {string} v @returns {string} */ v => { const m = /^\$(\d+)$/.exec(v), h = /^\u0001(\d+)\u0002$/.exec(v);
    if (m) { if (!args) no('its values are not beside it'); const e = /** @type {string[]} */ (args)[Number(m[1]) - 1]; if (e === undefined) no('a value is missing'); return e; }
    if (h) { const e = holes[Number(h[1])]; if (!valued(e)) no('a piece of SQL where a value would stand: ' + e.slice(0, 60)); return e; }
    if (/\u0001/.test(v)) { for (const x of v.matchAll(HOLE)) if (!valued(holes[Number(x[1])]) && !/^[A-Z_]+$/.test(holes[Number(x[1])])) no('a piece of SQL inside a word'); return '`' + v.slice(1, -1).replace(/''/g, "'").replace(/[\\`]/g, '\\$&').replace(HOLE, (_, i) => '${' + holes[Number(i)] + '}') + '`'; }
    return v[0] === "'" ? "'" + v.slice(1, -1).replace(/''/g, "'").replace(/[\\']/g, '\\$&') + "'" : v; };
  // the table, and what is read beside it
  const from = split(at('FROM'), /(?:LEFT JOIN|INNER JOIN|JOIN)\b/iy), kinds = tops(at('FROM'), /(?:LEFT JOIN|INNER JOIN|JOIN)\b/iy).map(x => x.word), named = /** @type {Map<string, string>} */ (new Map()), taken = new Set();
  const table = /** @param {string} x */ x => { const m = /^mench\.(?:active_(entities|intents|links)|(interactions))(?: (?:AS )?(\w+))?$/i.exec(x); return m ? { of: m[1] || m[2], as: m[3] || '' } : no('not a table of Mench by itself'); };
  const few = /^\((SELECT\b.*)\)(?: AS)? (\w+)$/is.exec(from[0]), inner = few && cut(few[1], ['FROM', 'WHERE', 'ORDER BY', 'LIMIT'], 'asks something of what another question found'); if (inner && (!inner.words.includes('LIMIT') || inner.what.split(',').some(x => !/^\s*(?:1|(?:\w+\.)?(?:[a-z]\w*|\*))\s*$/i.test(x)))) no('asks something of what another question found');
  const its = table(inner ? inner.at('FROM') : from[0]), main = { of: its.of, as: inner && few ? few[2] : its.as }, a = LETTER[main.of], main$ = a; taken.add(a); for (const x of [main.as, its.as]) if (x) named.set(x, a);
  const beside = from.slice(1).map((x, i) => { const [what, on, ...more] = split(x, /ON\b/iy); if (!on || more.length) no('joined in a way of its own'); const b = table(what), ties = /** @type {[string, string, string][]} */ ([]), rest = /** @type {string[]} */ ([]); if (!b.as) no('joined in a way of its own');
    for (const c of split(bared(on), /AND\b/iy).map(bared)) { const m = new RegExp('^' + COL + ' = ' + COL + '$').exec(c), [, x1, c1, x2, c2] = m || [], way = !m ? null : x1 === b.as && x2 !== b.as && COLUMNS.has(c2) ? [c1, x2, c2] : x2 === b.as && x1 !== b.as && COLUMNS.has(c1) ? [c2, x1, c1] : null; if (way && !ties.some(t => t[0] === way[0])) { ties.push(/** @type {any} */ (way)); continue; }
      const e = new RegExp('^' + b.as + '\\.(\\w+) = (\\w+\\(.*\\)|CASE .* END)$', 'is').exec(c); if (e && COLUMNS.has(e[1]) && !new RegExp('\\b' + b.as + '\\.').test(e[2]) && !ties.length) ties.push([e[1], '', e[2]]); else rest.push(c); }
    if (!ties.length) no('joined in a way of its own');
    let as = b.as[0] === LETTER[b.of] && !taken.has(b.as) ? b.as : LETTER[b.of]; for (let n = 2; taken.has(as); n++) as = LETTER[b.of] + n; taken.add(as); named.set(b.as, as); return { as, left: kinds[i] === 'LEFT JOIN', ties, rest }; });
  // a table goes by the letter of interactions.js: in the text, in a question inside it that has no such name of its own, and in what another module is told ('b.body')
  const moved = [...named].filter(([x, y]) => x !== y), re = moved.length ? new RegExp('(?<![\\w.])(' + moved.map(x => x[0]).join('|') + ')\\.', 'g') : null, inside = moved.length ? new RegExp('([\'"`])(' + moved.map(x => x[0]).join('|') + ')(?=[.\'"`])', 'g') : null;
  /* the values a text names by number ($3, in it or in what it is told by another module) are named after what they are: :me */
  const given = /** @type {Map<string, string>} */ (new Map()), name = /** @param {string} n */ n => { const e = value('$' + n), had = [...given].find(x => x[1] === e); if (had) return ':' + had[0];
    const w = (/^(?:N|Number)?\(?([A-Za-z]\w*)(?:\.id)?\)?$/.exec(e) || /\.(\w+)$/.exec(e) || [])[1] || 'x'; let k = /^[A-Z_]+$/.test(w) ? w.toLowerCase() : w; for (let i = 2; given.has(k); i++) k = k.replace(/\d*$/, '') + i; given.set(k, e); return ':' + k; };
  /* a question inside it that calls a table as one outside is called from now on: by a letter nobody has, from its bracket to the other */
  const apart = /** @param {string} x */ x => { for (let m, from = 0; (m = /\bmench\.\w+ (?:AS )?(\w+)/gi, m.lastIndex = from, m = m.exec(x)); from = m.index + 1) { const o = m[1]; if (!named.has(o) && !moved.some(y => y[1] === o)) continue;
      let a = m.index, b = m.index, deep = 0; for (; a >= 0; a--) { if (x[a] === ')') deep++; else if (x[a] === '(' && !deep--) break; } deep = 0; for (; b < x.length; b++) { if (x[b] === '(') deep++; else if (x[b] === ')' && !deep--) break; } if (a < 0) no('another name for a table, around a question inside it');
      const free = [...'kmnorstvwxyz'].find(k => !new RegExp('\\b' + k + '\\b').test(t + holes.join(' '))) || no('no letter is left'); let part = x.slice(a, b); if (new RegExp('\\bmench\\.\\w+ (?:AS )?' + o + '\\b.*\\bmench\\.\\w+ (?:AS )?' + o + '\\b', 'is').test(part)) no('another name for a table, around a question inside it');
      part = part.replace(HOLE, (h, i) => { const s = holes[Number(i)], quotes = new RegExp('([\'"])' + o + '(?=[.\'"])', 'g'); if (valued(s)) return h; if (!quotes.test(s) && !silent(s, [o])) no('another name for a table, beside a rule that may say it'); holes[Number(i)] = s.replace(quotes, '$1' + free); return h; }).replace(new RegExp('(?<![\\w.])' + o + '(?=\\.)', 'g'), free).replace(new RegExp('(\\bmench\\.\\w+ (?:AS )?)' + o + '\\b', 'i'), '$1' + free);
      x = x.slice(0, a) + part + x.slice(b); from = a; } return x; };
  const said = /** @param {string} x */ x => { if (!x) return x; if (re) x = apart(x);
    if (/\bmench\.(active_\w+|interactions)\./.test(x)) no('a table by its whole name');
    for (const m of x.matchAll(HOLE)) { const i = Number(m[1]); let h = holes[i]; if (/mench\.(active_\w+|interactions)\b/.test(h)) no('a table by its whole name');
      if (numbered(h)) no('a rule that names its values by number'); const plain = valued(h) || /^(?:[\w.]*\b[A-Z]+\.\w+|N\([\w.]+\))(?: [+*] \d+)?$/.test(h);
      if (!main.as && !plain && /^[\w.]+\('\w+'\)$/.test(h)) no('a rule about a table without a letter');
      if (inside && inside.test(h)) { inside.lastIndex = 0; if (!/^[\w.$]+\(.*\)$/s.test(h) || /=>|`/.test(h)) no('another name for a table, in a rule of another module'); h = h.replace(inside, (_, q, k) => q + named.get(k)); }
      else if (moved.length && !plain && !/^[\w.]+(?:\('\w+(?:\.\w+)?'[^`]*|\.replace\(\/[^/]+\/g, '\w+\.')\)$/.test(h) && !silent(h, moved.map(y => y[0]))) no('another name for a table, beside a rule that may say it');
      if (/\$\d/.test(h)) { if (/`/.test(h)) no('a value numbered in a rule put together'); h = h.replace(/\$(\d+)/g, (_, n) => name(n)); } holes[i] = h; }
    return (re ? x.replace(re, (_, k) => named.get(k) + '.') : x).replace(/\$(\d+)/g, (_, n) => name(n)); };
  const many = /** @type {string[]} */ ([]), some = /** @type {string[]} */ ([]), ruled = /** @type {string[]} */ ([]);
  const THAN = /** @type {Record<string, string>} */ ({ '>': 'over', '>=': 'from', '<': 'under', '<=': 'upto', LIKE: 'like', 'NOT LIKE': 'unlike', '~': 'match', '!~': 'unmatch' }), PUT = ' (>=|<=|>|<|NOT LIKE|LIKE|!~|~) ';
  /* What is to hold of a table, `a` in what it is said in: of the one that is asked, or of one beside it @param {string} a @param {string[]} conds */
  const holds = /** @param {string} a @param {string[]} conds @param {[string, string][]} [where] @param {boolean} [later] of the newest alone, once they are taken: what is said of the table itself is a rule */ (a, conds, where = [], later = false) => {
  const rules = /** @type {string[]} */ ([]), put = /** @param {string} k @param {string} v */ (k, v) => { where.push([k, v]); };
  const col = /** @param {string | undefined} x @param {string} c */ (x, c) => { const to = x ? named.get(x) || no('a table that is not there: ' + x) : a !== main$ ? no('a column of no table, beside another') : a; if (!COLUMNS.has(c)) no('no column: ' + c); return to === a ? c : to + '.' + c; };
  if (conds.some(c => /\bBETWEEN\b/i.test(c))) no('between two values');
  // a link between two entities: both conditions, wherever they stand
  const lone = new Set(); for (const c of conds) { const m = new RegExp('^' + COL + ' IS NULL$', 'i').exec(c); if (m && m[2] === 'intent_in' && conds.some(d => d.toLowerCase() === ((m[1] ? m[1] + '.' : '') + 'intent_out is null').toLowerCase())) { lone.add(c); lone.add((m[1] ? m[1] + '.' : '') + 'intent_out IS NULL'); } }
  const raw = /** @param {string} c */ c => rules.push(tops(c, /OR\b/iy).length ? '(' + said(c) + ')' : said(c));
  for (const c of conds) {
    { const k = new RegExp('^(?:lower\\()?' + COL + '\\)? ', 'i').exec(c), key = k && COLUMNS.has(k[2]) ? k : null; if (key && !lone.has(c)) { const to = col(key[1], key[2]), low = /^lower\(/i.test(c) ? col(key[1], 'id').replace(/id$/, 'named') : to; if (where.some(x => x[0] === low)) { raw(c); continue; } } }
    if (later && !/^\u0001\d+\u0002$/.test(c)) { const m = new RegExp('^(?:lower\\()?' + COL + '\\b', 'i').exec(c); if (m && COLUMNS.has(m[2]) && col(m[1], m[2]) === m[2]) { raw(c); continue; } }
    let m; const is = /** @param {string} x */ x => (m = new RegExp('^' + x + '$', 'i').exec(c)); if (!c || /^true$/i.test(c)) continue;
    if (lone.has(c)) { is(COL + ' IS NULL'); const k = col(/** @type {any} */ (m)[1], 'intent_in').replace('intent_in', 'alone'); if (!where.some(x => x[0] === k)) put(k, 'true'); continue; }
    if ((m = /^\u0001(\d+)\u0002$/.exec(c)) && bare(holes[Number(m[1])])) { const x = bare(holes[Number(m[1])]); put(col(x === '-' ? undefined : x, 'intent_in').replace('intent_in', 'alone'), 'true'); continue; }
    if (is(COL + ' IS NULL')) put(col(m[1], m[2]), 'mench.NONE');
    else if (is(COL + ' IS NOT NULL')) put(col(m[1], m[2]), 'mench.SOME');
    else if (is(COL + ' (?:= ANY|(?:<>|!=) ALL)\\(' + VAL + '\\)') && m[3][0] === "'") raw(c);      // (a list that is written as a text stays one)
    else if (is(COL + ' = ANY\\(' + VAL + '\\)')) { many.push(col(m[1], m[2])); put(col(m[1], m[2]), value(m[3])); }
    else if (is(COL + ' (?:<>|!=) ALL\\(' + VAL + '\\)')) { many.push(col(m[1], m[2])); put(col(m[1], m[2]), '{ not: ' + value(m[3]) + ' }'); }
    else if (is(COL + ' IN \\(' + VAL + '(?:, ?' + VAL + ')*\\)')) { some.push(col(m[1], m[2])); put(col(m[1], m[2]), '[' + /\((.*)\)$/.exec(c)[1].split(/, ?/).map(value).join(', ') + ']'); }
    else if (is('lower\\(' + COL + '\\) = (?:lower\\()?' + VAL + '\\)?') && /^(handle|hashtag)$/.test(m[2])) put(col(m[1], 'id').replace(/id$/, 'named'), value(m[3]));
    else if (is('lower\\(' + COL + '\\) = ANY\\(' + VAL + '\\)') && /^(handle|hashtag)$/.test(m[2])) { many.push(col(m[1], 'id').replace(/id$/, 'named')); put(col(m[1], 'id').replace(/id$/, 'named'), value(m[3])); }
    else if (is(COL + ' = ' + VAL)) put(col(m[1], m[2]), value(m[3]));
    else if (is(COL + ' (?:<>|!=) ' + VAL)) put(col(m[1], m[2]), '{ not: ' + value(m[3]) + ' }');
    else if (is(COL + PUT + VAL)) put(col(m[1], m[2]), '{ ' + THAN[m[3].toUpperCase()] + ': ' + value(m[4]) + ' }');
    else raw(c);
  }
  ruled.push(...rules); return { where, rule: rules.join(' AND ') };
  };
  const key = /** @param {[string | undefined, string]} x */ ([x, c]) => { const to = x ? named.get(x) || no('a table that is not there: ' + x) : a; if (!COLUMNS.has(c)) no('no column: ' + c); return to === a ? c : to + '.' + c; }, begins = /** @type {[string, string][]} */ ([]);
  if (beside.length) begins.push(['with', '{ ' + beside.map(b => { const ties = b.ties.map(([c, x, y]) => [c, x === '' ? quoted(said(y), holes) : "'" + key([x, y]) + "'"]), its = holds(b.as, b.rest); if (b.ties.some(t => !COLUMNS.has(t[0]))) no('no column: ' + b.ties[0][0]);
    return (b.left ? "'" + b.as + "?'" : b.as) + ': ' + (ties.length === 1 && ties[0][0] === 'id' && !b.rest.length && b.ties[0][1] !== '' ? ties[0][1] : '{ on: { ' + ties.map(([c, to]) => c + ': ' + to).join(', ') + ' }' + its.where.map(x => ', ' + pair(x)).join('') + (its.rule ? ', if: ' + quoted(its.rule, holes) : '') + ' }'); }).join(', ') + ' }']);
  const conds = /** @param {string} t */ t => (t ? split(t, /AND\b/iy).map(bared) : []);
  if (inner) { const { rule } = holds(a, conds(inner.at('WHERE')), begins), order = said(inner.at('ORDER BY')), most = value(inner.at('LIMIT')); begins.push(['newest', rule || !/^(?:\w+\.)?id DESC$/i.test(order) ? '{ most: ' + most + (/^(?:\w+\.)?id DESC$/i.test(order) ? '' : ', order: ' + quoted(order, holes)) + (rule ? ', if: ' + quoted(rule, holes) : '') + ' }' : most]); ruled.length = 0; }
  const { where, rule } = holds(a, conds(at('WHERE')), begins, !!inner);
  if ((args || []).some((_, i) => !numbers.has(i + 1))) no('a value that only a rule of another module names');
  const what = said(asks), order = said(at('ORDER BY')), by = said(at('GROUP BY')), having = said(at('HAVING')), many$ = /** @param {string} n */ n => (/^\u0001\d+\u0002$/.test(n) ? holes[Number(n.slice(1, -1))] : value(n)), limit = at('LIMIT'), after = at('OFFSET'); if (after && !limit) no('not one plain question');
  if (/[)\u0002] ?\u0001|[\w.]\u0001|\u0002\w|(?<!\b(?:AND|OR|NOT|LIKE|IN|THEN|ELSE|WHEN|ON|SELECT|WHERE|BY)) \u0001/i.test((' AND ' + ruled.join(' AND ')).replace(/'(?:[^']|'')*'/g, '').replace(/([=<>~|+*(,-]) \u0001/g, '$1AND \u0001'))) no('a rule put together from pieces');
  if (ruled.length && /(?<![:\w]):[a-z]/i.test(ruled.join(' ').replace(/(?<![:\w]):(\w+)/g, (m, k) => (given.has(k) ? '' : m)).replace(/'[^']*'/g, ''))) no('a colon in a rule');
  return { of: main.of, a, where, many, some, rule, given: [...given], what, order, by, having, holes, limit: !limit ? '' : after ? '[' + many$(limit) + ', ' + many$(after) + ']' : many$(limit) };
}

/* ---------- a source, read and written ---------- */
const quoted = /** @param {string} t @param {string[]} holes */ (t, holes) => { const one = /^\u0001(\d+)\u0002$/.exec(t); if (one) return holes[Number(one[1])]; const h = /[\u0001']/.test(t); return h ? '`' + t.replace(/[\\`]/g, '\\$&').replace(/\n/g, '\\n').replace(/\$\{/g, '\\${').replace(HOLE, (_, i) => '${' + holes[Number(i)] + '}') + '`' : "'" + t.replace(/\\/g, '\\\\') + "'"; };
const pair = /** @param {[string, string]} x */ ([k, v]) => (k === v && !k.includes('.') ? k : (/^[a-z_]\w*$/i.test(k) ? k : "'" + k + "'") + ': ' + v);
/** @param {ReturnType<typeof read>} x @param {string} ask @param {string[]} holes */
function call(x, ask, holes) {
  const one = pair, obj = [...x.where.map(one), ...(x.rule ? ['if: ' + quoted(x.rule, holes)] : []), ...(x.by ? ['by: ' + quoted(x.by, holes)] : []), ...(x.having ? ['having: ' + quoted(x.having, holes)] : []), ...(x.given.length ? ['given: { ' + x.given.map(one).join(', ') + ' }'] : [])];
  const rest = [x.what === '*' && !x.order && !x.limit ? '' : quoted(x.what, holes), x.order || x.limit ? quoted(x.order, holes) : '', x.limit].filter((v, i, all) => v || all.slice(i + 1).some(Boolean));
  return 'mench.' + x.of + '(' + ask + ', {' + (obj.length ? ' ' + obj.join(', ') + ' ' : '') + '}' + rest.map(v => ', ' + v).join('') + ')';
}
const BARES = /^(?:\w+\.)?(\w+)\(\s*(?:'([\w.]*)')?\s*\)$/;
/** The questions of a source: { line, start, end, sql, holes, args, to } or { why } @param {string} src */
function questions(src) {
  const acorn = require('acorn'), ast = /** @type {any} */ (acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, locations: true })), out = /** @type {any[]} */ ([]);
  // the small functions that say "a link that names no intent" in this file, by what they give
  const lone = new Set(); for (const m of src.matchAll(/\b(\w+) = (?:\(?(\w+)(?: = '\w+')?\)?) => `\$\{\2\}\.intent_in IS NULL AND \$\{\2\}\.intent_out IS NULL`/g)) lone.add(m[1]);
  const plain = new Map(); for (const m of src.matchAll(/\b(\w+) = [`'](\w+)\.intent_in IS NULL AND \2\.intent_out IS NULL[`']/g)) plain.set(m[1], m[2]);
  const bare = /** @param {string} h */ h => { const m = BARES.exec(h); return m && lone.has(m[1]) ? (/^mench\./.test(m[2] || '') ? '-' : m[2] || 'l') : plain.get(h) || ''; };
  const numbers = new Set(); for (const m of src.matchAll(/\{([^{}]*)\} = (?:require\('\.{1,2}\/ids'\)|(?:pub|spaces|ID)\b)/g)) for (const x of m[1].split(',')) { const n = /(\w+)\s*(?:=.*)?$/.exec(x.trim()); if (n && /^[A-Z][A-Z0-9_]*$/.test(n[1])) numbers.add(n[1]); }
  for (const m of src.matchAll(/\b([A-Z][A-Z0-9_]*) = (?:Number\(|N\(|\d+\b|ID\.\w+|pub\.\w+|spaces\.\w+|require\('\.{1,2}\/ids'\)\.\w+)/g)) numbers.add(m[1]);
  const valued = /** @param {string} e */ e => numbers.has(e) || /^(?:(?:ID|pub|spaces|social\.TYPE|LEGEND|TYPE|T|t|NAMED)\.\w+|Number\([^`]+\)|N\([^`]+\)|\w+\.id|Math\.floor\([^`]+\))$/.test(e);
  // the rules of this file that name a value by its number ($2): what they mean rests on the question they stand in
  const counted = new Set(), counts = /** @param {any} n @returns {boolean} */ n => !!n && (n.type === 'Literal' ? typeof n.value === 'string' && /\$\d/.test(n.value) : n.type === 'TemplateLiteral' ? n.quasis.some((/** @type {any} */ x) => /\$\d/.test(x.value.cooked)) || n.expressions.some(counts)
    : n.type === 'Identifier' ? counted.has(n.name) : n.type === 'ConditionalExpression' ? counts(n.consequent) || counts(n.alternate) : n.type === 'BinaryExpression' ? n.operator === '+' && (counts(n.left) || counts(n.right)) : n.type === 'ArrowFunctionExpression' ? n.body.type !== 'BlockStatement' && counts(n.body)
      : n.type === 'CallExpression' && (counts(n.callee) || n.arguments.some(counts) || (n.callee.type === 'MemberExpression' && counts(n.callee.object))));
  for (let turn = 0; turn < 3; turn++) { const see = /** @param {any} n */ n => { if (!n || typeof n.type !== 'string') return; if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && counts(n.init)) counted.add(n.id.name); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(see); else if (v && typeof v.type === 'string') see(v); } }; see(ast); }
  const numbered = /** @param {string} h */ h => { const names = h.replace(/'[^']*'/g, '').match(/(?<![.\w$])[A-Za-z_$][\w$]*/g) || []; return names.some(x => counted.has(x)); };
  // what a rule of this file says, as far as it is written in it: whether it may name one of these tables
  const defs = /** @type {Map<string, any[]>} */ (new Map()), bound = new Set(), names = /** @param {any} n @returns {string[]} */ n => (!n ? [] : n.type === 'Identifier' ? [n.name] : n.type === 'ObjectPattern' ? n.properties.flatMap((/** @type {any} */ p) => names(p.value || p.argument)) : n.type === 'ArrayPattern' ? n.elements.flatMap(names) : names(n.left || n.argument));
  const define = /** @param {any} n */ n => { if (!n || typeof n.type !== 'string') return; if (n.type === 'VariableDeclarator') { if (n.id.type === 'Identifier' && n.init) defs.set(n.id.name, [...(defs.get(n.id.name) || []), n.init]); else names(n.id).forEach(x => bound.add(x)); } if (n.params) n.params.flatMap(names).forEach((/** @type {string} */ x) => bound.add(x)); if (n.type === 'AssignmentExpression') names(n.left.type === 'MemberExpression' ? null : n.left).forEach(x => bound.add(x));
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(define); else if (v && typeof v.type === 'string') define(v); } }; define(ast);
  const quiet = /** @param {any} n @param {RegExp} re @param {Set<string>} seen @param {string} [of] the source it is read from @returns {boolean} */ (n, re, seen, of = src) => { const on = /** @param {any} x */ x => quiet(x, re, seen, of);
    if (n.type === 'Literal') return typeof n.value !== 'string' || !re.test(n.value); if (n.type === 'TemplateLiteral') return !n.quasis.some((/** @type {any} */ x) => re.test(x.value.cooked)) && n.expressions.every(on); if (valued(of.slice(n.start, n.end))) return true;
    if (n.type === 'Identifier') { if (bound.has(n.name) || !defs.has(n.name)) return false; if (seen.has(n.name)) return true; seen.add(n.name); return /** @type {any[]} */ (defs.get(n.name)).every(d => quiet(d, re, seen)); }
    if (n.type === 'CallExpression') { const told = n.arguments.filter((/** @type {any} */ x) => /Literal$/.test(x.type)); return told.every(on) && ((n.arguments[0] && typeof n.arguments[0].value === 'string' && /^[\w$.]+$/.test(of.slice(n.callee.start, n.callee.end))) || on(n.callee)); }
    return n.type === 'ArrowFunctionExpression' ? n.body.type !== 'BlockStatement' && on(n.body) : n.type === 'ConditionalExpression' ? on(n.consequent) && on(n.alternate) : n.type === 'AwaitExpression' ? on(n.argument) : n.type === 'BinaryExpression' && n.operator === '+' && on(n.left) && on(n.right); };
  const silent = /** @param {string} h @param {string[]} of */ (h, of) => quiet(acorn.parseExpressionAt(h, 0, { ecmaVersion: 'latest', allowAwaitOutsideFunction: true }), new RegExp('(?<![\\w.])(?:' + of.join('|') + ')(?:\\.|$)'), new Set(), h);
  const text = /** @param {any} n */ n => (n && n.type === 'Literal' && typeof n.value === 'string' ? { sql: n.value, holes: [] } : n && n.type === 'TemplateLiteral' ? { sql: n.quasis.map((/** @type {any} */ x, /** @type {number} */ i) => x.value.cooked + (i < n.expressions.length ? '\u0001' + i + '\u0002' : '')).join(''), holes: n.expressions.map((/** @type {any} */ e) => src.slice(e.start, e.end)) } : null);
  const S = /** @param {any} n */ n => src.slice(n.start, n.end), listed = /** @param {any} n */ n => (!n ? [] : n.type === 'ArrayExpression' && n.elements.every((/** @type {any} */ e) => e && e.type !== 'SpreadElement') ? n.elements.map(S) : null);
  const walk = /** @param {any} n @param {any[]} up */ (n, up) => { if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.arguments.length && !(n.callee.type === 'MemberExpression' && /^(query|asked)$/.test(n.callee.property.name))) { const t = text(n.arguments[0]);
      if (t && /^\s*SELECT\b/i.test(t.sql) && /\bmench\.(active_\w+|interactions|append)\b/.test(t.sql)) { const args = listed(n.arguments[1]), ask = S(n.callee), one = /** @type {any} */ ({ line: n.loc.start.line, start: n.start, end: n.end, sql: t.sql, holes: t.holes, args });
        try { if (n.arguments.length > 2) no('asked with more than its values'); if (n.arguments[1] && !args) no('its values are not beside it');
          if (/mench\.append/.test(t.sql)) Object.assign(one, wrote(t.sql, t.holes, args, ask, n, up, S));
          else { one.said = read(t.sql, [...t.holes], args, bare, valued, numbered, silent); one.to = call(one.said, ask, one.said.holes); } }
        catch (e) { if (!(e instanceof No)) throw e; one.why = e.message; } out.push(one); } }
    for (const k of Object.keys(n)) if (!['loc', 'start', 'end', 'type'].includes(k)) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, [...up, n])); else if (v && typeof v.type === 'string') walk(v, [...up, n]); } };
  walk(ast, []); return out;
}
/** An interaction that is written: what interactions.js calls it, and how much of the source that takes the place of. Where what it gives back is read as rows, the reading goes with it
    @param {string} sql @param {string[]} holes @param {string[] | null} args @param {string} ask @param {any} n @param {any[]} up @param {(n: any) => string} S */
function wrote(sql, holes, args, ask, n, up, S) {
  if (!args) no('its values are not beside it');
  const val = /** @param {string} v */ v => { const a = /^\$(\d+)$/.exec(v), h = /^\u0001(\d+)\u0002$/.exec(v); return a ? /** @type {string[]} */ (args)[Number(a[1]) - 1] : h ? holes[Number(h[1])] : v; }, replaces = /** @param {string} t */ t => /(^|\.)(REMOVAL|removed)$/.test(t), t = sql.replace(/\s+/g, ' ').trim(); let to = '';
  let m = /^SELECT mench\.append\((\S+), (\S+), (\S+?)((?:, p_\w+ => [^,()]+)*)\)(?: AS \w+)?$/.exec(t);
  if (m) { const says = [...m[4].matchAll(/p_(\w+) => ([^,()]+)/g)].map(x => [x[1], val(x[2].trim())]).filter(x => !/^null$/i.test(x[1])).sort((a, b) => FIELDS.indexOf(a[0]) - FIELDS.indexOf(b[0])), who = val(m[1]) + ', ' + val(m[2]);
    to = says.length === 1 && says[0][0] === 'replaces' && replaces(val(m[3])) ? 'mench.takeBack(' + ask + ', ' + who + ', ' + says[0][1] + ')' : 'mench.write(' + ask + ', ' + who + ', ' + val(m[3]) + (says.length ? ', { ' + says.map(([k, v]) => (k === v ? k : k + ': ' + v.replace(/ \?\? null$/, ''))).join(', ') + ' }' : '') + ')'; }
  else if ((m = /^SELECT count\(mench\.append\((\S+), (\S+), (\S+), p_replaces => x\.id\)\)(?: AS n)? FROM \(SELECT unnest\((\$\d+)::bigint\[\]\) AS id ORDER BY 1\) x$/.exec(t)) && replaces(val(m[3]))) to = 'mench.takeBack(' + ask + ', ' + val(m[1]) + ', ' + val(m[2]) + ', ' + val(m[4]) + ')';
  else no('written in a form of its own');
  let i = up.length - 1, node = n, p = up[i]; const waited = p && p.type === 'AwaitExpression'; if (waited) { node = p; p = up[--i]; }
  if (p.type === 'ExpressionStatement') return { to };
  const named = p.type === 'VariableDeclarator' && p.id.type === 'ArrayPattern' && p.id.elements.length === 1 && p.id.elements[0] && p.id.elements[0].type === 'ObjectPattern' && p.id.elements[0].properties.length === 1 && p.id.elements[0].properties[0].key.name === 'id' ? p.id.elements[0].properties[0].value : null;
  if (waited && named) return { to: S(named) + ' = await ' + to, start: p.start, end: p.end };
  if (waited && p.type === 'MemberExpression' && p.object === node && p.computed && up[i - 1].type === 'MemberExpression' && up[i - 1].object === p && /^(id|n)$/.test(up[i - 1].property.name)) { let whole = up[i - 1], j = i - 2; const q = up[j]; if (q && q.type === 'CallExpression' && /^(N|Number)$/.test(S(q.callee)) && q.arguments[0] === whole) { whole = q; j--; } return { to: up[j] && up[j].type === 'MemberExpression' && up[j].object === whole ? '(await ' + to + ')' : 'await ' + to, start: whole.start, end: whole.end }; }
  return no('what it gives back is read in a way of its own');
}
const FIELDS = ['entity_in', 'entity_out', 'intent_in', 'intent_out', 'num', 'value', 'replaces'];
/** whether a source says `mench.links(…)` and the like in its code, and not only in a text @param {string} src */
function asks(src) {
  let found = false; const walk = /** @param {any} n */ n => { if (found || !n || typeof n.type !== 'string') return; if (n.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'mench') found = true; for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  walk(require('acorn').parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true })); return found;
}
/** the source with each question said with interactions.js that can be: those inside another first @param {string} src @param {string} file */
function rewrite(src, file) {
  for (let turn = 0; turn < 6; turn++) {
    const can = questions(src).filter(x => x.to), some = can.filter(x => !can.some(y => y !== x && y.start >= x.start && y.end <= x.end)).sort((a, b) => b.start - a.start); if (!some.length) break;
    for (const x of some) src = src.slice(0, x.start) + x.to + src.slice(x.end);
  }
  if (!/\bmench = require\(/.test(src) && asks(src)) { const at = src.search(/^const .*require\(/m), line = "const mench = require('" + (file.includes('/') ? '../' : './') + "interactions');\n"; src = at < 0 ? src.replace("'use strict';\n", "'use strict';\n" + line) : src.slice(0, at) + line + src.slice(at); }
  return src;
}
module.exports = { files, read, call, questions, rewrite, No };

if (require.main === module) {
  const how = process.argv[2] || '', but = process.argv.slice(3); let can = 0, left = 0;
  for (const f of files()) { if (but.includes(f)) continue;
    const at = path.join(ROOT, f), src = fs.readFileSync(at, 'utf8'), all = questions(src); can += all.filter(x => x.to).length; left += all.filter(x => x.why).length;
    if (how === '--write') { const now = rewrite(src, f); if (now !== src) fs.writeFileSync(at, now); }
    else for (const x of all) if (how === '--rest' ? x.why : x.to) console.log(f + ':' + x.line + '  ' + (x.why || x.to).slice(0, 220));
  }
  console.log(how === '--write' ? can + ' said with interactions.js' : how === '--rest' ? left + ' stay in SQL' : can + ' written out that interactions.js can say' + (can ? ': node tools/interactions.js --write' : '') + '; ' + left + ' stay in SQL');
  if (!how && can) process.exitCode = 1;
}
