// https://mench.com/@3904955 Mench Tests
// What is put into the page as HTML is escaped first: the site's own texts (Tx, W and menuSay give a text as it is, Hx gives it safe) and
// whatever a member wrote. A name with a script in it would otherwise run in the browser of whoever reads it. Run: node escape.test.js
'use strict';
const assert = require('assert'), acorn = require('./tools/words.js').findAcorn(), pageparts = require('./pageparts');
if (!acorn) { console.log('escape: not read (no parser here: npm install brings acorn)'); process.exit(0); }
const TEXTS = new Set(['Tx', 'W', 'menuSay', 'pfMoney', 'gbMoney', 'pfGone']),      // (a price names its currency as the booking system wrote it)
  WRITTEN = /^(name|title|text|bio|about|value|label|said|words|cover|url|href|host|email|phone|address|note|reason|subject|city|country|handle|hashtag)$/;
const AS_HTML = { __proto__: null, fl: a => [a[3]], coverSet: a => [a[2]], pfPill: a => [a[1]], Hx: a => a.slice(2), Mx: a => a.slice(2) };      // what these are handed there is written as HTML
const kids = n => n.type === 'BinaryExpression' && n.operator === '+' || n.type === 'LogicalExpression' ? [n.left, n.right] : n.type === 'ConditionalExpression' ? [n.consequent, n.alternate] : null;
const ends = n => { const k = n && kids(n); return !n ? [] : k ? k.flatMap(ends) : [n]; };      // the pieces a joined text is made of, whichever way its conditions go
const bare = n => n.type === 'CallExpression' ? TEXTS.has(n.callee.name) : n.type === 'MemberExpression' && !n.computed && WRITTEN.test(n.property.name) && !(n.object.type === 'MemberExpression' && n.object.property.name === 'most');      // (most: how long a name may be)
function found(src) {
  const out = []; let joined = 0;
  (function walk(n, up) {
    if (!n || typeof n.type !== 'string') return;
    const whole = n.type === 'BinaryExpression' && n.operator === '+' && !(up && up.type === 'BinaryExpression' && up.operator === '+') ? ends(n) : [], html = whole.some(x => x.type === 'Literal' && /<\/?[a-z]|">|="$/i.test(String(x.value))) ? whole : [];
    const given = n.type === 'CallExpression' && AS_HTML[n.callee.name] ? AS_HTML[n.callee.name](n.arguments).flatMap(ends) : n.type === 'AssignmentExpression' && /^(inner|outer)HTML$/.test((n.left.property || {}).name || '') ? ends(n.right) : [];
    if (html.length) joined++; for (const x of [...html, ...given]) if (bare(x)) out.push([x.loc.start.line, src.slice(x.start, x.end).slice(0, 80)]);
    for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, n)); else if (v && typeof v.type === 'string') walk(v, n); }
  })(acorn.parse(src, { ecmaVersion: 'latest', locations: true }), null);
  return { out, joined };
}
// the check finds what it is for
assert.strictEqual(found("const a = '<b>' + x.name + '</b>', b = '<b>' + esc(x.name) + '</b>', c = x.name + ', ' + W('A'), d = '<i>' + (y ? Tx('A', \"b\") : Hx('A', \"b\")) + '</i>', e = fl('a', 'b', '', Tx('A', \"b\"));").out.length, 3);
const page = found(pageparts.code()), said = page.out.map(([line, what]) => { const w = pageparts.where(line); return (w ? w.file + ':' + w.line : line) + ' ' + what; });
assert.deepStrictEqual([...new Set(said)], [], 'put into the page as it is: escape it (Hx in place of Tx, esc() around the rest)');
assert(page.joined > 1000, 'the page is read');
console.log('escape: ' + page.joined + ' pieces of HTML, and nothing in them that is not escaped');
