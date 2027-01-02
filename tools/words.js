// @ts-check
// https://mench.com/@3901966 Words
// Wraps every text the page writes itself in a call that names its entity on Mench (see apps/3901966.js).
//
//   node tools/words.js              what would change: how many texts are still written bare, and where
//   node tools/words.js --write      wrap them in place (the page's parts, and the server's sources)
//   node tools/words.js --fix        only put right the handles of calls whose text was edited by hand (needs no parser)
//   node tools/words.js --list       the texts it would wrap, one a line
//   node tools/words.js --loose      what the server writes that reads like words for a person and is not wrapped, to look over
//
// It reads the source with a parser, acorn, a development package of this project: `npm install` brings it, and ACORN
// can say where another one is. Nothing the server runs needs it. The page builds its HTML by joining strings, so each
// joined text is read as HTML:
// what stands between two tags, or in an attribute a reader meets (aria-label, title, placeholder, alt), is shown. A
// value joined into such a stretch becomes a {} in the text and an argument of the call. A sentence that runs across
// <b>, <i>, <code>, a link or a span stays one text. A string that is not HTML is wrapped when it is handed to something
// that shows it. Run twice, it changes nothing the second time. On a merge conflict in a part of the page keep your
// own line and run this again. The page is read whole, as the one program its parts make when joined (pageparts.js), and
// what is found is said and written part by part.
//
// What Mench calls a thing is said by its entity (apps/7780728.js): a text that says one bare ("Open the space") has it put in braces
// ("Open the {space}") as it is wrapped, and by --fix when it was edited by hand. A word that means something else there (a voice note,
// the link to a page) is written in the list OTHER below, or, for the words that often do (OFTEN), simply left without its braces.
//
// The server's sources are read another way, since most of their strings are not for a reader (SQL, keys, lines of the
// log): a text is wrapped, in Sx(), only where it is handed to something that answers a person. That is a refusal
// (new Say("…"), new Refuse("…"), new Fail(404, "…"), say("…"), and the few helpers SAYAT names) or a property or a
// name a reader is shown ({ error: "…" }, { note: "…" }, why = "…"). Anything else a person reads is wrapped by hand,
// as Sx('', "…"), and --fix gives it its handle.
'use strict';
const fs = require('fs'), path = require('path');
const words = require('../apps/3901966.js'), pageparts = require('../pageparts.js'), terms = require('../apps/7780728.js');

const SHOWN_ATTR = new Set(['aria-label', 'title', 'placeholder', 'alt']);
const INLINE = new Set(['b', 'i', 'em', 'strong', 'code', 'a', 'span', 'small', 'u', 'kbd', 'mark', 'sup', 'sub', 'abbr', 'cite', 'q', 's']);
const KEPT = new Set(['b', 'i', 'em', 'strong', 'code', 'u', 'kbd', 'small', 'mark', 'sup', 'sub']);      // written without attributes, these stay in the text as they are
const RAWTEXT = new Set(['script', 'style']);
const HOLE = '\u0000';
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', middot: '·', times: '×', rarr: '→', larr: '←', uarr: '↑', darr: '↓', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', check: '✓', bull: '•', copy: '©', deg: '°', laquo: '«', raquo: '»' };
const decode = s => s.replace(/&(#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] !== undefined ? ENT[e] : m);
const unknownEntity = s => { for (const m of s.matchAll(/&([a-zA-Z]+);/g)) if (ENT[m[1]] === undefined) return m[0]; return ''; };
// the text a piece of a string's source stands for
const unescape = raw => raw.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g, (m, e) => e[0] === 'u' && e.length > 1 ? String.fromCodePoint(parseInt(e[1] === '{' ? e.slice(2, -1) : e.slice(1), 16)) : e[0] === 'x' && e.length > 1 ? String.fromCharCode(parseInt(e.slice(1), 16))
  : ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0', '\n': '', '\r\n': '', '\r': '' })[e] ?? e);
// functions whose arguments are keys, addresses or selectors, never words for a reader
const KEYFN = new Set(['Tx', 'Hx', 'Mx', 'Sx', 'W', 'H', 'L', 'D', 'word', 'pic', 'urlOf', '$', 'get', 'post', 'ask', 'fetch', 'go', 'querySelector', 'querySelectorAll', 'closest', 'matches', 'getAttribute', 'hasAttribute', 'removeAttribute', 'setAttribute', 'addEventListener', 'removeEventListener', 'add', 'remove', 'toggle', 'contains',
  'getItem', 'setItem', 'removeItem', 'createElement', 'createElementNS', 'getElementById', 'has', 'set', 'delete', 'startsWith', 'endsWith', 'includes', 'indexOf', 'lastIndexOf', 'split', 'join', 'replace', 'replaceAll', 'match', 'matchAll', 'test', 'padStart', 'padEnd', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString',
  'append', 'pushState', 'replaceState', 'observe', 'animate', 'dispatchEvent', 'CustomEvent', 'Event', 'URL', 'RegExp', 'DateTimeFormat', 'NumberFormat', 'icon', 'coverIcon', 'appHead', 'reportPage', 'matchMedia', 'setProperty', 'getPropertyValue', 'slice', 'String', 'Number', 'isVideo', 'Error', 'Set', 'Map', 'act', 'actRow',
  'relRow', 'card', 'keyAt', 'keyList', 'hsName', 'c', 'focus', 'scrollIntoView', 'execCommand', 'encodeURIComponent', 'decodeURIComponent', 'parse', 'stringify', 'assign', 'from', 'of', 'push', 'some', 'find', 'filter', 'map', 'forEach', 'open', 'close', 'removeChild', 'appendChild', 'insertBefore', 'prepend', 'after', 'before', 'route',
  'render', 'setTimeout', 'trim', 'digest', 'importKey', 'sign', 'require', 'postMessage', 'log', 'error', 'warn', 'info',
  'menuNode', 'menuKids', 'menuHolds', 'menuChoices', 'menuPairs', 'menuEntry', 'menuSay', 'menuOpts', 'menuHeads', 'menuCells', 'asForm']);      // (a menu on Mench by the handle it was born with, and a choice of it by its key: start.js; a form, by what it is a form of: page/asks.js)
const KEYTO = /^(authorization|className|href|src|type|id|value|cssText|display|method|htmlFor|rel|target|action|kind|mode|state|view|tab|key|by|dir|what|does|sort|order|transform|cells|height|width|left|top|right|bottom|position|overflow|opacity|visibility|transition|animation|background|color|font|cursor|handle|cover|icon|cls|url|path|verb|scope|accept|autocomplete|inputMode|enterKeyHint|role|lang|charset|encoding|credentials|cache|redirect|referrerPolicy|contentType|responseType|rootMargin|behavior|block|inline|capture|passive|once)$/;
// what a string is handed to when it is shown as it stands
const SHOWFN = new Set(['empty', 'toast', 'sure', 'alert', 'confirm', 'prompt', 'note', 'fail']);
const SHOWTO = /^(textContent|innerText|title|placeholder|alt|ariaLabel)$/;
// a value that draws a picture or a block stands at the edge of a text like a tag does
const PICTURE = /^\(*\s*(icon|pic|coverIcon|avatar|wsIcon|chkIcon|appHead|head|empty|mediaOf|logo|mark|tick|x|plus|spin)\b\s*\(|^\(*\s*(x|plus|tick|ic|ico|av|img|svg)\s*\)*$/;
// the server: what a text is handed to when it answers a person
// (which of its arguments are words: new Fail(404, "…"), new Refuse("a_code", "…"), fail(400, id, code, "…"), and what a
// test found: pass("…"), fail("…"))
const SAYAT = { push: [0], Say: [0], Refuse: [0, 1], Fail: [1], PmsError: [0], say: [0], taken: [0], fail: [0, 3], pass: [0], wrong: [1], skip: [1], wall: [1], no: [1], refuse: [1] };
const SAYTO = /^(error|say|said|says|asks|mind|label|words|who|name|title|text|about|summary|description|email|error_description|note|why|message|bad|cols|rows|placeholder)$/;
const ONEWORD = /^(error|cols|rows|placeholder)$/;       // ...and where one word alone is words too
// ...and what reads like words but is a line of the log, a query or a key, for --loose
const QUIETFN = new Set(['log', 'error', 'warn', 'info', 'debug', 'line', 'q', 'lq', 'run', 'query', 'Error', 'TypeError', 'RegExp', 'require', 'Sx', 'ok', 'test', 'strictEqual', 'writeHead', 'setHeader', 'createHash', 'createHmac', 'update', 'digest',
  'replace', 'split', 'join', 'startsWith', 'endsWith', 'includes', 'indexOf', 'get', 'set', 'has', 'idOf', 'idsOf', 'pathOf', 'exec', 'match', 'padStart', 'padEnd', 'from', 'toString', 'quiet']);
// a code, a key or an address is not words: words have a space in them, or a value among them, or are one capitalized word
// (nor is a list of keys: "name, says", "AccountEmail Email"; nor a part of a query)
const QUERY = /\b(IS (NOT )?(NULL|TRUE)|(ANY|ALL|NOT|EXISTS) \(|(ANY|ALL)\(|LIKE)|::[a-z]|\w\.\w+ (=|<|>|<>|>=|<=) |^(<|>|<>|>=|<=) /;
const reads = t => { const s = t.replace(/\{\}/g, ' ').trim(); return /[A-Za-z]{2}/.test(s) && !/^[a-z0-9_.:\/-]+$/.test(s) && !/^[a-z]+\??(, [a-z]+\??)+$/.test(s) && !QUERY.test(t) && !(/[a-z][A-Z]/.test(s) && /^[A-Z][A-Za-z]+( [A-Z][A-Za-z]+)*$/.test(s)) && (/\s/.test(s) || /\{\}/.test(t) || /^[A-Z][a-z]+[.!?]?$/.test(s)); };
// a default the code falls back on, not words for a reader
const NEVER = new Set(['Mench', 'MENCH']);
// parts of the page whose text is not wrapped here (none today: About's prose is texts like the rest)
const LATER = [];

/* ---------- the terms of a text (apps/7780728.js) ---------- */
const escaped = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), lastOf = s => s.slice(s.lastIndexOf(' ') + 1);
const SAID = new RegExp('(?<![A-Za-z0-9_@#/.&$\\-’\'{])(?:an? )?(' + Object.keys(terms.TERMS).flatMap(k => [k, k.slice(0, k.length - lastOf(k).length) + terms.many(lastOf(k))]).sort((a, b) => b.length - a.length).map(escaped).join('|') + ')(?![A-Za-z0-9_/@}]|-[A-Za-z]|\\.[A-Za-z])', 'gi');
const CALLED = new RegExp('(?<![A-Za-z0-9_@#/.&$\\-’\'{\\[])(?:[Aa]n? )?(' + terms.CALLED.map(escaped).join('|') + ')(?![A-Za-z0-9_/@}\\]]|-[A-Za-z]|\\.[A-Za-z])', 'g');
// A text with its terms in braces. `sure`: only the words that hardly ever mean anything else
function braced(text, sure = false) {
  const outside = (t, re, put) => { const shut = [...terms.apart(t), ...[/\{[^{}]*\}/g, /`[^`]*`/g, /https?:\/\/\S+/g].flatMap(x => [...t.matchAll(x)].map(m => [m.index, m.index + m[0].length]))];
    return t.replace(re, (all, word, at) => shut.some(([a, b]) => at < b && at + all.length > a) || !put(word) ? all : '{' + all + '}'); };
  return outside(outside(text, SAID, word => !/^[A-Z]{2,}$/.test(word) && !(sure && terms.OFTEN.has(terms.one(word).toLowerCase()))), CALLED, () => true);
}
// what a source's calls say bare that they should not, and the same source with it put right. A call with no handle yet is new
const bareTerms = src => words.calls(src).filter(c => braced(c.text, true) !== c.text);
const putTerms = src => src.replace(/\b(Tx|Hx|Mx|Sx)\('([A-Za-z0-9]*)', ("(?:[^"\\\n]|\\.)*")/g, (all, fn, handle, lit) => { let t; try { t = JSON.parse(lit); } catch (e) { return all; } const now = braced(t, !!handle); return now === t ? all : fn + "('" + handle + "', " + JSON.stringify(now); });

const calleeName = n => !n ? '' : n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' && !n.computed ? n.property.name : '';
const isHtml = t => /<\/?[a-zA-Z][^<>]*>/.test(t) || /<[a-zA-Z][a-zA-Z0-9]*[\s\u0000]/.test(t) || /^[^<>"]*"[\s\u0000]*[a-z-]+="/.test(t) || /^[^<>]*"?\s*>/.test(t) && /[a-z"\u0000]\s*>/.test(t.slice(0, t.indexOf('>') + 1)) && /^["\s\u0000]/.test(t) || /(^|\s)[a-z-]+="[^"]*$/.test(t) || /^"[\s>]/.test(t) || /^"$/.test(t.trim());
const hasWords = s => /[A-Za-z]{2}/.test(s);
// a string that is not HTML and goes somewhere unknown reads like words for a person: one capitalized word, several words
// with a capital among them, or a sentence. Class names, keys and addresses do not.
const looks = t => { const s = t.replace(/\{\}/g, '').trim(); return hasWords(s) && !/^[A-Z0-9_]+$/.test(s) && !/[<>=\\{}\[\]|^~`]|:\/\/|^[\/.#@&?!*+-]|\.(js|css|png|svg|json|md|html)\b|^[a-z]+:[a-z]/.test(s) && (/^[A-Z][a-z]+$/.test(s) || (/\s/.test(s) && /[A-Z]/.test(s)) || (/\s/.test(s) && /[a-z][.!?…]$/.test(s))); };

function plan(src, acorn, opt = {}) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', preserveParens: true, sourceType: opt.module ? 'module' : 'script' });
  const partOf = words.parts(src), later = at => LATER.some(re => re.test(partOf(at)));
  const edits = [], holeState = new Map(), logic = new Set(), report = { html: 0, attr: 0, plain: 0, skipped: [], compared: [], loose: [], early: [] };

  const pieces = (n, acc) => {
    if (n.type === 'BinaryExpression' && n.operator === '+') { pieces(n.left, acc); pieces(n.right, acc); }
    else if (n.type === 'Literal' && typeof n.value === 'string') acc.push({ lit: true, kind: 'str', node: n, a: n.start + 1, b: n.end - 1, quote: src[n.start] });
    else if (n.type === 'TemplateLiteral') n.quasis.forEach((q, i) => { acc.push({ lit: true, kind: 'tq', node: n, a: q.start, b: q.end, quote: '`' }); if (i < n.expressions.length) acc.push({ hole: true, kind: 'thole', node: n.expressions[i], tpl: n, oa: q.end, ob: n.quasis[i + 1].start }); });
    else acc.push({ hole: true, kind: 'hole', node: n, oa: n.start, ob: n.end });
    return acc;
  };
  const keyIn = (p, child) => p ? Object.keys(p).find(k => p[k] === child || (Array.isArray(p[k]) && p[k].includes(child))) : '';

  // where the value of a joined text goes: into the HTML of a bigger text, or to a call, an assignment, a property…
  function sinkOf(top, anc) {
    let cur = top, i = anc.length - 1, p = anc[i], k = keyIn(p, cur), escaped = false;
    for (;;) {
      if (!p) return { kind: 'top' };
      // esc(…) only makes its text safe for HTML: where the text goes is where the call stands
      if (p.type === 'CallExpression' && k === 'arguments' && calleeName(p.callee) === 'esc' && p.arguments.length === 1) { escaped = true; cur = p; p = anc[--i]; k = keyIn(p, cur); continue; }
      if ((p.type === 'ConditionalExpression' && k !== 'test') || p.type === 'LogicalExpression' || p.type === 'ParenthesizedExpression' || p.type === 'ArrayExpression' || p.type === 'SpreadElement' || (p.type === 'SequenceExpression' && p.expressions[p.expressions.length - 1] === cur)) { cur = p; p = anc[--i]; k = keyIn(p, cur); continue; }
      if ((p.type === 'BinaryExpression' && p.operator === '+') || p.type === 'TemplateLiteral') {
        const st = holeState.get(cur);
        if (st && st !== 'PLAIN') return { kind: 'html', state: st, escaped };
        while (p && ((p.type === 'BinaryExpression' && p.operator === '+') || p.type === 'TemplateLiteral')) { cur = p; p = anc[--i]; k = keyIn(p, cur); }
        continue;
      }
      break;
    }
    if (p.type === 'CallExpression' || p.type === 'NewExpression') return k === 'arguments' ? { kind: 'arg', fn: calleeName(p.callee), idx: p.arguments.indexOf(cur), escaped } : { kind: 'callee' };
    if (p.type === 'AssignmentExpression' && k === 'right') { const l = p.left; return { kind: 'assign', to: l.type === 'MemberExpression' && !l.computed ? l.property.name : l.type === 'Identifier' ? l.name : '', escaped }; }
    if (p.type === 'AssignmentPattern' && k === 'right') return { kind: 'var', name: p.left.type === 'Identifier' ? p.left.name : '' };
    if (p.type === 'Property' && k === 'value') return { kind: 'prop', name: p.key.type === 'Identifier' ? p.key.name : String(p.key.value) };
    if (p.type === 'Property' && k === 'key') return { kind: 'key' };
    if (p.type === 'VariableDeclarator' && k === 'init') return { kind: 'var', name: p.id.type === 'Identifier' ? p.id.name : '' };
    if (p.type === 'BinaryExpression') return { kind: 'compare' };
    if (p.type === 'SwitchCase') return { kind: 'case' };
    if (p.type === 'MemberExpression') return k === 'property' ? { kind: 'index' } : { kind: 'member' };
    if (p.type === 'ReturnStatement' || p.type === 'ArrowFunctionExpression') return { kind: 'return' };
    if (p.type === 'ExpressionStatement') return { kind: 'stmt' };
    if (p.type === 'TaggedTemplateExpression') return { kind: 'tagged' };
    if (p.type === 'UnaryExpression') return { kind: 'unary' };
    return { kind: p.type };
  }
  const dead = c => /^(compare|case|index|stmt|callee|key|tagged|unary|member|top|ImportDeclaration|ExportNamedDeclaration)$/.test(c.kind) || (c.kind === 'arg' && KEYFN.has(c.fn)) || ((c.kind === 'assign' || c.kind === 'prop') && KEYTO.test(c.to || c.name || '')) || (c.kind === 'html' && !(c.state === 'TEXT' || (c.state.startsWith('VALUE:') && SHOWN_ATTR.has(c.state.slice(6)))));

  function readJoined(top, ps, anc) {
    let text = ''; const map = [];
    ps.forEach((p, i) => { if (p.hole) { text += HOLE; map.push([i, -1]); } else for (let k = p.a; k < p.b; k++) { text += src[k]; map.push([i, k]); } });
    const html = isHtml(text), sink = sinkOf(top, anc), off = dead(sink) || later(top.start);
    const holeSrc = ti => { const n = ps[map[ti][0]].node; return src.slice(n.start, n.end); };
    const mark = (ti, st) => { const p = ps[map[ti][0]]; if (p.hole) holeState.set(p.node, off ? 'DEAD' : st); };
    if (!hasWords(text.replace(/\u0000/g, ''))) { for (let i = 0; i < text.length; i++) if (text[i] === HOLE) mark(i, html ? 'TAG' : 'PLAIN'); if (!html) return; }

    // ---- a stretch [s, e) of the text as parts: words, values, and the tags that stay in the words
    const lit = (s, e) => ({ t: 'lit', s, e }), val = (s, e, more) => ({ t: 'val', s, e, ...more });
    const flat = (s, e) => { const out = []; let i = s; while (i < e) { if (text[i] === HOLE) { out.push(val(i, i + 1, { js: true })); i++; } else { let j = i; while (j < e && text[j] !== HOLE) j++; out.push(lit(i, j)); i = j; } } return out; };
    const textOf = (parts, mode) => parts.map(p => p.t === 'val' ? '{}' : (() => { let out = '', i = p.s; while (i < p.e) { const pi = map[i][0]; let j = i; while (j < p.e && map[j][0] === pi) j++; out += unescape(text.slice(i, j)); i = j; } return mode === 't' ? out : decode(out); })()).join('');
    const group = parts => { const out = []; for (const p of parts) { const last = out[out.length - 1]; if (p.t === 'val' && last && last.t === 'val' && last.e === p.s) { last.e = p.e; last.js = last.js && p.js; last.tag = last.tag || p.tag; last.el = false; } else if (!(p.t === 'lit' && p.s >= p.e)) out.push({ ...p }); } return out; };
    // trim: spaces at the edges stay outside; a value at an edge stays in only when it is glued to the words
    function trim(parts) {
      parts = group(parts);
      for (let changed = true; changed && parts.length;) {
        changed = false;
        const a = parts[0], z = parts[parts.length - 1];
        if (a.t === 'lit') { const m = /^(\s|&nbsp;|\\n|\\t)+/.exec(text.slice(a.s, a.e)); if (m) { a.s += m[0].length; changed = true; } if (a.s >= a.e) { parts.shift(); changed = true; continue; } }
        if (z.t === 'lit') { const m = /(\s|&nbsp;|\\n|\\t)+$/.exec(text.slice(z.s, z.e)); if (m) { z.e -= m[0].length; changed = true; } if (z.s >= z.e) { parts.pop(); changed = true; continue; } }
        if (a.t === 'val' && !a.tag) {
          const next = parts[1], after = next && next.t === 'lit' ? text.slice(next.s, next.e) : '';
          const glued = /^([:%)”’\/,.;!?]|'s|\\'s|’s|\s+[a-z])/.test(after) && (a.js ? !PICTURE.test(holeSrc(a.s)) : a.kept);
          if (!glued) { parts.shift(); changed = true; continue; }
        }
        if (z.t === 'val' && !z.tag && parts.length) {
          const prev = parts[parts.length - 2], before = prev && prev.t === 'lit' ? text.slice(prev.s, prev.e) : '';
          const glued = /([@#(“‘"\/\-:=]|\S\s+)$/.test(before) && (z.js ? !PICTURE.test(holeSrc(z.e - 1)) : z.kept);
          if (!glued) { parts.pop(); changed = true; continue; }
        }
      }
      return parts;
    }
    // ---- one text: where it stands in the source, and what takes its place
    function emit(parts, mode, kind, call) {
      parts = trim(parts);
      if (!parts.length) return;
      if (call && !(parts[0].s === 0 && parts[parts.length - 1].e === text.length)) return report.skipped.push([top.start, 'marked by hand, with a value at its edge that is not part of the words: write it as Sx(\'\', "…", value)', text.replace(/\u0000/g, '{}')]);
      const said = textOf(parts, mode), lits = parts.filter(p => p.t === 'lit').map(p => text.slice(p.s, p.e)).join(' ');
      if (!hasWords(said.replace(/\{\}/g, '').replace(/<\/?[a-z]+>/g, '')) || NEVER.has(said) || /^https?:\/\/\S+$/.test(said)) return;      // (a name, and an address given as an example, are the same in any words)
      if (/\{\}/.test(lits)) return report.skipped.push([top.start, 'the text itself holds {}', said]);
      if (mode !== 't' && unknownEntity(lits)) return report.skipped.push([top.start, 'an entity this tool does not know: ' + unknownEntity(lits), said]);
      const markup = mode !== 't' && parts.some(p => p.t === 'lit' && /<\/?[a-z]+>/.test(text.slice(p.s, p.e)));
      const S = parts[0].s, E = parts[parts.length - 1].e, p0 = ps[map[S][0]], pL = ps[map[E - 1][0]];
      const tplOf = p => p.kind === 'tq' ? p.node : p.kind === 'thole' ? p.tpl : null, same = tplOf(p0) && tplOf(p0) === tplOf(pL);
      let R0 = text[S] === HOLE ? p0.oa : map[S][1], R1 = text[E - 1] === HOLE ? pL.ob : map[E - 1][1] + 1;
      let left = p0.kind === 'str' ? p0.quote + ' + ' : p0.kind === 'hole' ? '' : same ? '${' : '` + ';
      let right = pL.kind === 'str' ? ' + ' + pL.quote : pL.kind === 'hole' ? '' : same ? '}' : ' + `';
      if (p0.kind === 'str' && R0 === p0.a) { R0--; left = ''; }                       // the text opens its string: the string's own quote goes with it
      if (pL.kind === 'str' && R1 === pL.b) { R1++; right = ''; }
      const fn = opt.server ? 'Sx' : mode === 't' ? 'Tx' : markup ? 'Mx' : 'Hx', name = braced(mode === 't' ? said : words.oneLine(said));
      if (opt.server && !anc.some(n => /Function/.test(n.type))) report.early.push([top.start, name]);      // read once, when the file is loaded: it would never follow Mench
      const vals = parts.filter(p => p.t === 'val');
      if (call) { R0 = call.start; R1 = call.end; left = right = ''; }      // Sx('', 'Saved ' + n + ' items') becomes Sx('Say…', "Saved {} items", n)
      edits.push({ R0, R1, kind, fn, text: name, at: top.start, sink: sink.kind + (sink.fn ? ':' + sink.fn : '') + (sink.to ? ':' + sink.to : '') + (sink.name ? ':' + sink.name : '') + (sink.state ? ':' + sink.state : ''), build: render => left + fn + "('" + words.handleOf(name) + "', " + JSON.stringify(name) + vals.map(v => ', ' + exprOf(v.s, v.e, render)).join('') + ')' + right });
      report[kind]++;
    }
    // the source of a value: the pieces of the text it covers, joined as they were
    function exprOf(s, e, render) {
      const segs = []; let i = s;
      while (i < e) {
        const pi = map[i][0], p = ps[pi];
        if (p.hole) { const code = render(p.node.start, p.node.end); segs.push({ js: true, code: p.node.type === 'ParenthesizedExpression' || /^[\w$.]+(\([\w$.,' ]*\))?$/.test(code) ? code : '(' + code + ')' }); i++; }      // a name or a plain call needs no brackets around it
        else { let j = i; while (j < e && map[j][0] === pi) j++; segs.push({ code: p.quote + render(map[i][1], map[j - 1][1] + 1) + p.quote }); i = j; }
      }
      // several values in a row were joined one by one onto a string: keep them strings, unless they open the text
      const lead = segs.length > 1 && segs[0].js && !(map[s][0] === 0) ? "'' + " : '';
      return lead + segs.map(x => x.code).join(' + ');
    }

    if (opt.server) {
      // every value is plain, so a text inside a value is read for where the whole text goes
      const says = (sink.kind === 'arg' && Object.hasOwn(SAYAT, sink.fn) && SAYAT[sink.fn].includes(sink.idx)) || ((sink.kind === 'prop' || sink.kind === 'var') && SAYTO.test(sink.name)) || (sink.kind === 'assign' && SAYTO.test(sink.to));
      ps.forEach(p => { if (p.hole) holeState.set(p.node, says ? 'PLAIN' : 'DEAD'); });
      const whole = unescape(text.replace(/\u0000/g, '{}')), oneWord = !/\s/.test(whole.trim()) && !/\{\}/.test(whole);
      // a text marked by hand: Sx('', 'Saved ' + n + ' items'), whatever it is handed to. One already in its final shape, Sx('', "Saved"), is left to --fix
      const parent = anc[anc.length - 1], marked = parent && parent.type === 'CallExpression' && calleeName(parent.callee) === 'Sx' && parent.arguments.length === 2 && parent.arguments[1] === top
        && parent.arguments[0].type === 'Literal' && parent.arguments[0].value === '' && !(top.type === 'Literal' && src[top.start] === '"' && src.slice(top.start, top.end) === JSON.stringify(top.value));
      if (marked) { ps.forEach(p => { if (p.hole) holeState.set(p.node, 'DEAD'); }); return emit(flat(0, text.length), 't', 'plain', parent); }
      // one word alone is a refusal's words ("Error"), a heading of a table ({ cols: ['Month'] }), and otherwise a key ({ note: 'Note' })
      if (says && reads(whole) && !(oneWord && !(sink.kind === 'arg' || ONEWORD.test(sink.name || sink.to || '')))) return emit(flat(0, text.length), 't', 'plain');
      // what is left, for someone to look over: it reads like a sentence and goes somewhere that is not the log, a query or a key
      const quiet = /^(compare|case|index|stmt|callee|key|tagged|unary|member|top)$/.test(sink.kind) || (sink.kind === 'arg' && (QUIETFN.has(sink.fn) || KEYFN.has(sink.fn))) || sink.kind === 'html';
      if (!says && !quiet && reads(whole) && /^[A-Z“"'(@#]/.test(whole.trim()) && !/^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|CREATE|ALTER|DROP)\b/.test(whole) && !/\b(mench\.|WHERE|JOIN|IS NOT NULL|IS NULL)\b/.test(whole))
        report.loose.push([top.start, sink.kind + (sink.fn ? ':' + sink.fn : '') + (sink.to ? ':' + sink.to : '') + (sink.name ? ':' + sink.name : ''), whole]);
      return;
    }
    if (!html) {
      for (let i = 0; i < text.length; i++) if (text[i] === HOLE) mark(i, 'PLAIN');
      if (off) return;
      const whole = text.replace(/\u0000/g, '{}');
      const asHtml = (sink.kind === 'assign' && /^(innerHTML|outerHTML)$/.test(sink.to)) || (sink.kind === 'arg' && sink.fn === 'insertAdjacentHTML' && sink.idx === 1);
      const toHtml = !sink.escaped && (sink.kind === 'html' || asHtml || /&(#\d+|[a-z]+);/.test(whole));
      const shown = sink.kind === 'html' || asHtml || (sink.kind === 'arg' && SHOWFN.has(sink.fn)) || (sink.kind === 'assign' && SHOWTO.test(sink.to)) || looks(unescape(whole));
      if (!shown || NEVER.has(whole)) return;
      if (sink.kind !== 'html' && ps.length === 1 && logic.has(top.value)) return report.compared.push([top.start, top.value]);
      return emit(flat(0, text.length), toHtml ? 'h' : 't', 'plain');
    }

    // ---- HTML: tags, the values of attributes, and the stretches between tags
    const blocks = [], attrs = [];
    let block = null;
    const open = s => { block = { s, tags: [] }; }, close = e => { if (block) { block.e = e; blocks.push(block); block = null; } };
    const tagEnd = i => { let q = false; for (let j = i + 1; j < text.length; j++) { const c = text[j]; if (c === '"') q = !q; else if (!q && c === '>') return j; else if (!q && c === '<' && /[a-zA-Z\/]/.test(text[j + 1] || '')) return -1; } return -1; };
    function inTag(s, e, st0) {                                   // the inside of a tag, or the tail of one: its attributes
      let st = st0 || 'TAG', attr = '', vs = 0, i = s;
      while (i < e) {
        const c = text[i];
        if (st === 'TAG') {
          if (c === HOLE) mark(i, 'TAG');
          const m = /^([a-zA-Z-]+)="/.exec(text.slice(i, i + 48));
          if (m && (i === 0 || /[\s"\u0000]/.test(text[i - 1]))) { attr = m[1].toLowerCase(); i += m[0].length; vs = i; st = 'VALUE'; continue; }
        } else if (c === '"') { if (SHOWN_ATTR.has(attr)) attrs.push({ s: vs, e: i }); st = 'TAG'; }
        else if (c === HOLE) mark(i, 'VALUE:' + attr);
        i++;
      }
      if (st === 'VALUE' && SHOWN_ATTR.has(attr)) attrs.push({ s: vs, e });
      return st;
    }
    let i = 0, state = 'TEXT';
    const firstLt = text.search(/<[a-zA-Z\/!]/), firstGt = text.indexOf('>');
    if ((firstGt >= 0 && (firstLt < 0 || firstGt < firstLt)) || (firstLt < 0 && firstGt < 0)) {
      state = 'TAG';
      const m = /^([^"=<>]*)"/.exec(text);                       // the tail of a value begun before this text: not ours to read
      if (m && !/[a-z-]+=$/.test(m[1])) { for (let k = 0; k < m[0].length; k++) if (text[k] === HOLE) mark(k, 'TAG'); i = m[0].length; }
      const end = text.indexOf('>', i), stop = end < 0 ? text.length : end;
      inTag(i, stop); i = stop;
    } else open(0);
    while (i < text.length) {
      const c = text[i];
      if (state === 'TAG') { if (c === '>') { state = 'TEXT'; i++; open(i); continue; } const end = text.indexOf('>', i), stop = end < 0 ? text.length : end; inTag(i, stop); i = stop; continue; }
      if (c === '<' && /[a-zA-Z\/!]/.test(text[i + 1] || '')) {
        const m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(text.slice(i, i + 48)), name = m ? m[2].toLowerCase() : '', end = tagEnd(i);
        if (m && end >= 0 && INLINE.has(name) && block) {
          block.tags.push({ s: i, e: end + 1, name, close: !!m[1], bare: /^<\/?[a-zA-Z0-9]+\s*>$/.test(text.slice(i, end + 1)) });
          inTag(i + m[0].length, end); i = end + 1; continue;
        }
        close(i);
        if (m && !m[1] && RAWTEXT.has(name)) { const stop = text.toLowerCase().indexOf('</' + name, i + 1), to = stop < 0 ? text.length : stop; for (let k = i; k < to; k++) if (text[k] === HOLE) mark(k, 'TAG'); i = to; if (stop < 0) break; }
        state = 'TAG'; i++; continue;
      }
      if (c === HOLE) mark(i, 'TEXT');
      i++;
    }
    if (state === 'TEXT') close(text.length);
    if (off) return;

    for (const a of attrs) emit(flat(a.s, a.e), 'h', 'attr');
    for (const b of blocks) {
      // pair the inline tags of this stretch into elements; when they do not pair, each bit between tags stands alone
      const roots = [], stack = []; let paired = true;
      for (const t of b.tags) {
        if (!t.close) stack.push({ open: t, kids: [] });
        else { const el = stack.pop(); if (!el || el.open.name !== t.name) { paired = false; break; } el.close = t; (stack.length ? stack[stack.length - 1].kids : roots).push(el); }
      }
      if (stack.length) paired = false;
      if (!paired) { let p = b.s; for (const t of b.tags) { emit(flat(p, t.s), 'h', 'html'); p = t.e; } emit(flat(p, b.e), 'h', 'html'); continue; }
      const outside = (s, e, kids) => { let out = '', p = s; for (const k of kids) { out += text.slice(p, k.open.s) + ' '; p = k.close.e; } return (out + text.slice(p, e)).replace(/\u0000/g, ' '); };
      const wordsIn = el => hasWords(outside(el.open.e, el.close.s, el.kids)) || el.kids.some(wordsIn);
      const plainTags = !/&lt;|&#0*60;|&#x0*3c;/i.test(text.slice(b.s, b.e));
      // the parts of a stretch that reads as one text: an element with words in it keeps its words in the text, its
      // tags staying as written (<b>) or standing as values (a link, a span with a class); one without is a value whole
      const build = (s, e, kids) => {
        const out = []; let p = s;
        for (const k of kids) {
          out.push(...flat(p, k.open.s));
          if (wordsIn(k)) {
            const keep = plainTags && k.open.bare && KEPT.has(k.open.name);
            out.push(keep ? lit(k.open.s, k.open.e) : val(k.open.s, k.open.e, { tag: true }), ...build(k.open.e, k.close.s, k.kids), keep ? lit(k.close.s, k.close.e) : val(k.close.s, k.close.e, { tag: true }));
          } else out.push(val(k.open.s, k.close.e, { el: true, kept: k.open.bare && KEPT.has(k.open.name) && /\u0000/.test(text.slice(k.open.e, k.close.s)) }));
          p = k.close.e;
        }
        out.push(...flat(p, e));
        return out;
      };
      // An element with words in it reads on with the words around it when it stands among them as a word does: a space
      // or a mark between them ("press <b>Save</b>, then…"). Set against them with nothing between ("<b>Title</b>Line"),
      // or after a sentence that has ended, it is a text of its own.
      const seg = (s, e, kids) => {
        let p = s, run = [];
        const flush = to => { if (hasWords(outside(p, to, run))) emit(build(p, to, run), 'h', 'html'); else for (const k of run) if (wordsIn(k)) seg(k.open.e, k.close.s, k.kids); };
        kids.forEach((k, n) => {
          if (!wordsIn(k)) return run.push(k);
          const before = outside(p, k.open.s, run), after = outside(k.close.e, e, kids.slice(n + 1)), inner = outside(k.open.e, k.close.s, []).trim();
          const left = hasWords(before) && /[\s(“"‘'\/–—-]$/.test(before) && !/[.!?]\s*$/.test(before);
          const right = hasWords(after) && /^[\s,.;:!?)”’'"…\/–—-]/.test(after) && !(/[.!?:]$/.test(inner) && !hasWords(before));
          if (left || right) return run.push(k);
          flush(k.open.s); seg(k.open.e, k.close.s, k.kids); p = k.close.e; run = [];
        });
        flush(e);
      };
      seg(b.s, b.e, roots);
    }
  }

  // what the code compares a string with, or looks something up by: such a text is never wrapped where it stands alone
  const anc = [];
  (function visit(n) {
    if (!n || typeof n.type !== 'string') return;
    const parent = anc[anc.length - 1];
    if (n.type === 'Literal' && typeof n.value === 'string' && parent) {
      const k = keyIn(parent, n);
      if ((parent.type === 'BinaryExpression' && parent.operator !== '+') || parent.type === 'SwitchCase' || (parent.type === 'MemberExpression' && k === 'property') || (parent.type === 'Property' && k === 'key') || (parent.type === 'CallExpression' && k === 'arguments' && KEYFN.has(calleeName(parent.callee)))
        || (parent.type === 'ArrayExpression' && anc[anc.length - 2] && anc[anc.length - 2].type === 'MemberExpression')) logic.add(n.value);
    }
    if (n.type === 'Property' && !n.computed && n.key.type === 'Identifier') logic.add(n.key.name);
    if (n.type === 'VariableDeclarator' && n.id.name === 'APP_VIEWS') n.init.properties.forEach(p => logic.add(p.value.value));      // (the apps, each by the handle it was born with)
    anc.push(n);
    for (const key of Object.keys(n)) { if (key === 'start' || key === 'end') continue; const c = n[key]; if (Array.isArray(c)) c.forEach(visit); else if (c && typeof c.type === 'string') visit(c); }
    anc.pop();
  })(ast);
  (function visit(n) {
    if (!n || typeof n.type !== 'string') return;
    const parent = anc[anc.length - 1];
    const inPlus = parent && parent.type === 'BinaryExpression' && parent.operator === '+';
    const isTop = !inPlus && ((n.type === 'BinaryExpression' && n.operator === '+') || n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string'));
    if (isTop && !(parent && parent.type === 'TaggedTemplateExpression')) { const ps = pieces(n, []); if (ps.some(p => p.lit)) { try { readJoined(n, ps, anc); } catch (e) { report.skipped.push([n.start, 'could not be read: ' + e.message, src.slice(n.start, n.start + 60)]); } } }
    anc.push(n);
    for (const key of Object.keys(n)) { if (key === 'start' || key === 'end') continue; const c = n[key]; if (Array.isArray(c)) c.forEach(visit); else if (c && typeof c.type === 'string') visit(c); }
    anc.pop();
  })(ast);
  report.logic = logic;
  return { edits, report };
}

// The source with every edit made. Edits nest (a text inside a value of another text), never overlap otherwise.
function apply(src, edits, stretch) {                                              // (stretch: only this [from, to) of the source, as one part of the page is)
  const list = edits.slice().sort((a, b) => a.R0 - b.R0 || b.R1 - a.R1);
  for (let i = 1, end = 0, stack = []; i <= list.length; i++) {                 // refuse anything that only half overlaps
    const prev = list[i - 1]; while (stack.length && stack[stack.length - 1].R1 <= prev.R0) stack.pop();
    if (stack.length && prev.R1 > stack[stack.length - 1].R1) throw new Error('two texts overlap at ' + prev.R0);
    stack.push(prev);
  }
  const render = (a, b) => {
    let out = '', pos = a;
    for (let i = lower(a); i < list.length && list[i].R0 < b; i++) {
      const e = list[i];
      if (e.R0 < pos || e.R1 > b) continue;                                       // inside one already written, or not wholly in this stretch
      out += src.slice(pos, e.R0) + e.build(render); pos = e.R1;
    }
    return out + src.slice(pos, b);
  };
  const lower = a => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].R0 < a) lo = m + 1; else hi = m; } return lo; };
  return stretch ? render(stretch[0], stretch[1]) : render(0, src.length);
}

function findAcorn() {
  for (const where of [process.env.ACORN, 'acorn']) { if (!where) continue; try { return require(where); } catch (e) { /* not here */ } }      // the one ACORN names, then the project's own
  return null;
}
// A source with every bare text wrapped, and what was found. Throws when the result is not a program. `server`: the
// source is one of the server's, read by where a text goes (see the top of this file).
function wrap(src, acorn = findAcorn(), opt = {}) {
  if (!acorn) throw new Error('the acorn parser is not installed here: run `npm install`, or set ACORN to where it is');
  const { edits, report } = plan(src, acorn, opt), code = words.fix(apply(src, edits));
  acorn.parse(code, { ecmaVersion: 'latest', sourceType: opt.module ? 'module' : 'script' });
  return { code, edits, report };
}
module.exports = { plan, apply, wrap, findAcorn, looks, reads, mark: braced, bareTerms, putTerms };

if (require.main === module) {
  const root = path.join(__dirname, '..'), arg = process.argv[2] || '', only = process.argv[3] || '';
  const files = words.sources(root).filter(x => !only || x.file === only), lineOf = (src, at) => src.slice(0, at).split('\n').length;
  const page = files.some(x => !x.server && !x.alone) ? pageparts.parts(root) : [];                // one part named, and the whole page is read: a part alone is no program
  const sources = [...(page.length ? [{ file: 'the page', src: pageparts.code(root), server: false }] : []), ...files.filter(x => x.server || x.alone)];
  const at$ = (file, src, at) => { const line = lineOf(src, at), w = file === 'the page' ? pageparts.where(line, root) : null; return w ? [w.file, w.line] : [file, line]; };
  if (arg === '--fix') {
    let put = 0;
    for (const { file, src } of files) { const out = words.fix(putTerms(src)); if (out !== src) { fs.writeFileSync(path.join(root, file), out); put++; } }
    console.log(put ? 'handles and terms put right in ' + put + ' files' : 'every handle matches its text, and every term is said by its entity'); process.exit(0);
  }
  const acorn = findAcorn();
  if (!acorn) { console.error('This tool reads the sources with the acorn parser, which is not installed here. Run `npm install` (it is a development package of this project), or set ACORN to where it is.'); process.exit(2); }
  let bare = 0;
  if (!arg) for (const { file, src } of files) { const said = bareTerms(src); bare += said.length; if (said.length) console.log(file + ': ' + said.length + ' texts say a term with no braces (`--fix` puts them). The first: ' + braced(said[0].text, true).slice(0, 120)); }
  for (const { file, src, server } of sources) {
    const { code, edits, report } = wrap(src, acorn, { server, module: /^extension\/(?!content)/.test(file) });
    if (arg === '--list') { for (const e of edits) console.log([...at$(file, src, e.at), e.kind, e.fn, e.sink, e.text].join('\t')); continue; }
    if (arg === '--loose') { for (const [at, sink, said] of report.loose) console.log([...at$(file, src, at), sink, said.replace(/\s+/g, ' ').slice(0, 160)].join('\t')); continue; }
    bare += edits.length;
    if (edits.length || !server) console.log(file + ': ' + edits.length + ' texts written bare' + (server ? '' : ': ' + report.html + ' between tags, ' + report.attr + ' in attributes, ' + report.plain + ' handed to something that shows them') + '; ' + new Set(edits.map(e => e.text)).size + ' different');
    bare += report.skipped.length;
    for (const [at, why, said] of report.skipped) console.log('  left as it is, ' + at$(file, src, at).join(' line ') + ': ' + why + ' — ' + String(said).slice(0, 80));
    for (const [at, said] of report.early) console.log('  ' + at$(file, src, at).join(' line ') + ' is read once, when the file is loaded, and would never follow Mench: ' + String(said).slice(0, 80));
    if (server && words.calls(code).length && !/require\('\.\.?\/say'\)/.test(code)) console.log('  ' + file + ' calls Sx and does not require say.js yet');
    if (arg === '--write' && code !== src) {
      if (file === 'the page') { for (const p of page) { const out = words.fix(apply(src, edits, [p.at, p.at + p.src.length])); if (out !== p.src) fs.writeFileSync(path.join(root, p.file), out); } }
      else fs.writeFileSync(path.join(root, file), code);
      console.log('  wrapped, ' + words.calls(code).length + ' calls now');
    }
  }
  if (arg === '--list' || arg === '--loose' || arg === '--write') process.exit(0);
  process.exit(bare ? 1 : 0);
}
