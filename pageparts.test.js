// The page's code as it is sent (pageparts.js): the same program as the parts say, on the same lines. Run: node pageparts.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), acorn = require('acorn'), { code, read, files, scripts, appOf, bare, bareCss, sent: sentOf, told, icons } = require('./pageparts');
const tokens = src => { const out = []; for (const t of acorn.tokenizer(src, { ecmaVersion: 'latest', locations: true })) out.push(t.loc.start.line + ' ' + t.type.label + ' ' + (t.value && t.value.pattern !== undefined ? t.value.pattern + '/' + t.value.flags : t.value)); return out; };
const same = (src, what) => { const a = tokens(src), b = tokens(bare(src)), i = a.findIndex((t, k) => t !== b[k]); assert.ok(a.length === b.length && i < 0, what + ': ' + a[i] + ' became ' + b[i]); };

const page = code(), sent = bare(page);
same(page, 'the page'); assert.strictEqual(sent.split('\n').length, page.split('\n').length, 'a line moved');
assert.ok(sent.length < page.length * 0.9 && !/\n[ \t]/.test(sent.replace(/`(?:[^`\\]|\\[^])*`/g, '')), 'the comments or the spaces are still there');
for (const f of ['web/icons.js', ...scripts()]) same(read(f), f);
// what a slash, a quote and a template can be
for (const src of ['a = b / c / d; // x', 'a = b /* one */ / c', 'if (x) y = /[/]\\/"/g.test(z) ? `a ${b ? `c // ${ { d: 1 }.d / 2 }` : /`/} /* e */` : "//"', 'return_ = x.return / 2', 'const u = () => { return /a\\/b/i };', "s = 'it\\'s // here' + \"/* and */\"", 'a = 1\n  /* two\n  lines */ b = 2', 'x = a++ / 2', 'f(/x/, [/y/], {z: /z/})', 'é = "—" // ok', 'a\u00a0= 1']) same(src, src);

const css = require('./pageparts').styles(), rules = s => s.replace(/\/\*[^]*?\*\//g, '').replace(/\s+/g, '');
assert.strictEqual(rules(bareCss(css)), rules(css)); assert.ok(!/\/\*|\n\s/.test(bareCss(css)));
assert.strictEqual(bareCss('a{}\n\n  /* x */\n  b::before { content: "/* kept */"; }\n'), 'a{}\nb::before { content: "/* kept */"; }\n');
/* What Mench says is divided as the code is (told): each app has what its own parts alone name, every page the rest, and nobody what no part names */
const menus = require('./apps/7748583'), low = s => String(s).toLowerCase(), server = read('server.js'), listed = Object.keys(require('./ids').WORDS).concat([...(/\nconst WORDS = \{([^}]*)\};/.exec(server) || ['', ''])[1].matchAll(/(\w+): 0\b/g)].map(m => m[1]));
const word = h => ({ id: 1, handle: h, name: h + ' now', cover: 'far fa-x', about: 'of ' + h }), W = Object.fromEntries([...listed, 'IconLock', 'NobodySaysThisName'].map(h => [low(h), word(h)]));
const data = { mark: 'm', perPage: 9, lists: { forms: 1 }, words: W, tree: Object.fromEntries(menus.ROOTS.map(m => [low(m), { n: m }])) }, rows = Object.values(menus.ROWS), { every, own } = told(data, [...rows, 'NobodySaysThisName']);
assert.deepStrictEqual([every.perPage, every.lists, every.mark, own.get('44403').lists], [9, undefined, undefined, { forms: 1 }]);
assert.deepStrictEqual([every.words.nobodysaysthisname.name, told(data).every.words.nobodysaysthisname, every.words.iconlock], ['NobodySaysThisName now', undefined, { handle: 'IconLock', cover: 'far fa-x' }], 'what no part spells, and an icon');
assert.deepStrictEqual([every.words.verifywebsite.about, own.get('3900164').words.pmscompanyof.about, own.get('3900164').words.pmslines.name, every.words.pmscompanyof, every.words.tasks.about], ['of VerifyWebsite', 'of PMSCompanyOf', 'PMSLines now', undefined, undefined], 'what a word says of itself goes where a part asks for it');
for (const m of rows) assert.ok(every.tree[low(m)], 'the tabs of an app are drawn by the page: ' + m);
const first = sentOf('3900164', Buffer.from('tell({}); ')).toString(); assert.ok(first.startsWith("'use strict'; tell({}); ") && first.split('\n').length === sentOf('3900164').toString().split('\n').length, 'it stands on the first line, and every line stays where it was');
// Each name a part says is told to it, written out whole; and none is kept that nobody says
const needs = JSON.parse(read('page/needs.json')), hears = (id, h) => { const k = low(h), of = [every, own.get(id), ...(needs[id] || []).map(x => own.get(x))].filter(Boolean); return of.some(x => (x.words || {})[k] || (x.tree || {})[k] || Object.entries(menus.BARS).some(([bar, of]) => (x.tree || {})[low(bar)] && of.map(low).includes(k))); };
const SAYS = new Set(['W', 'H', 'word', 'pic', 'ofItself', 'appHead', 'menuNode', 'menuKids', 'menuChoices', 'menuPairs', 'menuEntry', 'menuSay', 'menuOpts', 'menuHeads', 'menuCells']), wrong = [], drawn = new Set();
const names = n => (n.type === 'Literal' ? [n.value] : n.type === 'ConditionalExpression' ? [...names(n.consequent), ...names(n.alternate)] : n.type === 'LogicalExpression' ? [...names(n.left), ...names(n.right)] : []).filter(v => typeof v === 'string' && v);
for (const f of [...files(), ...scripts()]) { const src = read(f), id = (appOf(f) || '').split('.')[0], line = n => f + ':' + src.slice(0, n.start).split('\n').length + '  ' + src.slice(n.start, n.end).replace(/\s+/g, ' ').slice(0, 90); (function walk(n) {
  if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk);
  if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'icon' && n.arguments[0]) for (const h of names(n.arguments[0])) drawn.add(h.replace(/-on$/, ''));
  if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && SAYS.has(n.callee.name) && n.arguments[0]) { const a = n.arguments[0];
    if (/^(BinaryExpression|TemplateLiteral)$/.test(a.type)) wrong.push(line(n) + '  is put together: write each name out whole');
    if (n.callee.name === 'ofItself' && a.type !== 'Literal' && f !== 'page/start.js') wrong.push(line(n) + '  asks what a word says of itself by no name of its own');
    for (const h of names(a)) if (h !== 'IconMagnifier' && !hears(id, h)) wrong.push(line(n) + '  is not told ' + h + ': name it in WORDS (server.js), or in the menus'); }
  if (n.type === 'MemberExpression' && !n.computed && n.property.name === 'about' && /^\(?word\(/.test(src.slice(n.object.start - 1, n.object.end)) && f !== 'page/start.js') wrong.push(line(n) + '  is not told: ofItself(…)');
  for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k]); })(acorn.parse(src, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true })); }
assert.ok(!wrong.length, 'what the page says of Mench:\n  ' + wrong.slice(0, 20).join('\n  '));
assert.deepStrictEqual(icons(), [...drawn].sort(), 'every icon a page draws by its name is found, also where one of several is chosen: Mench Tests looks whether each has its entity');
const { every: all, own: its } = told(data), sentTo = new Set([all, ...its.values()].flatMap(x => Object.keys(x.words || {}))), asked = new Set([...fs.readdirSync(__dirname).filter(f => /\.js$/.test(f)), ...fs.readdirSync(path.join(__dirname, 'apps')).filter(f => /\.js$/.test(f)).map(f => 'apps/' + f)].filter(f => !/\.test\.|\.page/.test(f)).flatMap(f => [...read(f).matchAll(/\bwords\)?\.([a-z0-9]+)\b/g)].map(m => m[1])));
assert.deepStrictEqual(listed.filter(h => !sentTo.has(low(h)) && !asked.has(low(h))), [], 'names kept for the page that no part of it says: take them out of WORDS (server.js, ids.js)');
console.log('the page as it is sent: 2 tests passed (' + Math.round(sent.length / 1000) + ' of ' + Math.round(page.length / 1000) + ' thousand characters)');
