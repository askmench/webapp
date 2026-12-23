// The page's code as it is sent (pageparts.js): the same program as the parts say, on the same lines. Run: node pageparts.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), acorn = require('acorn'), { code, bare, bareCss } = require('./pageparts');
const tokens = src => { const out = []; for (const t of acorn.tokenizer(src, { ecmaVersion: 'latest', locations: true })) out.push(t.loc.start.line + ' ' + t.type.label + ' ' + (t.value && t.value.pattern !== undefined ? t.value.pattern + '/' + t.value.flags : t.value)); return out; };
const same = (src, what) => { const a = tokens(src), b = tokens(bare(src)), i = a.findIndex((t, k) => t !== b[k]); assert.ok(a.length === b.length && i < 0, what + ': ' + a[i] + ' became ' + b[i]); };

const page = code(), sent = bare(page);
same(page, 'the page'); assert.strictEqual(sent.split('\n').length, page.split('\n').length, 'a line moved');
assert.ok(sent.length < page.length * 0.9 && !/\n[ \t]/.test(sent.replace(/`(?:[^`\\]|\\[^])*`/g, '')), 'the comments or the spaces are still there');
for (const f of ['icons.js']) same(fs.readFileSync(path.join(__dirname, 'web', f), 'utf8'), f);
// what a slash, a quote and a template can be
for (const src of ['a = b / c / d; // x', 'a = b /* one */ / c', 'if (x) y = /[/]\\/"/g.test(z) ? `a ${b ? `c // ${ { d: 1 }.d / 2 }` : /`/} /* e */` : "//"', 'return_ = x.return / 2', 'const u = () => { return /a\\/b/i };', "s = 'it\\'s // here' + \"/* and */\"", 'a = 1\n  /* two\n  lines */ b = 2', 'x = a++ / 2', 'f(/x/, [/y/], {z: /z/})', 'é = "—" // ok', 'a\u00a0= 1']) same(src, src);

const css = fs.readFileSync(path.join(__dirname, 'web', 'styles.css'), 'utf8'), rules = s => s.replace(/\/\*[^]*?\*\//g, '').replace(/\s+/g, '');
assert.strictEqual(rules(bareCss(css)), rules(css)); assert.ok(!/\/\*|\n\s/.test(bareCss(css)));
assert.strictEqual(bareCss('a{}\n\n  /* x */\n  b::before { content: "/* kept */"; }\n'), 'a{}\nb::before { content: "/* kept */"; }\n');
console.log('the page as it is sent: 1 test passed (' + Math.round(sent.length / 1000) + ' of ' + Math.round(page.length / 1000) + ' thousand characters)');
