// What the page is sent at once, and what each app's own code needs to be there (pageparts.js, page/bring.js). Run: node page/bring.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), test = require('node:test'), acorn = require('../tools/words.js').findAcorn(), page = require('../pageparts');
if (!acorn) { console.log('bring: not read (no parser here: npm install brings acorn)'); process.exit(0); }
const whose = id => (id ? 'app ' + id : 'the shared parts');

// The names a program declares at its top, and those it says without declaring them, each with the line, and whether it says it while it is run or only later, inside a function
const bound = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(x => bound(x.type === 'RestElement' ? x.argument : x.value)) : p.type === 'ArrayPattern' ? p.elements.flatMap(bound) : bound(p.type === 'AssignmentPattern' ? p.left : p.argument);
const declared = body => body.flatMap(s => (s.type === 'VariableDeclaration' ? s.declarations.flatMap(d => bound(d.id)) : /^(Function|Class)Declaration$/.test(s.type) ? [s.id.name] : []));
function names(src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true }), says = new Map();
  (function walk(n, scopes, inside, key, up) {
    if (!n) return; if (Array.isArray(n)) return n.forEach(x => walk(x, scopes, inside, key, up)); if (typeof n.type !== 'string') return;
    if (n.type === 'Identifier') {
      if ((up.type === 'MemberExpression' && key === 'property' && !up.computed) || (up.type === 'Property' && key === 'key' && !up.computed) || (/Definition$/.test(up.type) && key === 'key') || /^(Labeled|Break|Continue)/.test(up.type)) return;
      if (!scopes.some(s => s.has(n.name))) { const had = says.get(n.name) || { line: n.loc.start.line, early: false }; if (!inside) had.early = true; says.set(n.name, had); } return; }
    const fn = /Function/.test(n.type), own = fn ? [...n.params.flatMap(bound), ...(n.type === 'FunctionExpression' && n.id ? [n.id.name] : []), 'arguments', ...(n.body.type === 'BlockStatement' ? declared(n.body.body) : [])] : n.type === 'BlockStatement' ? declared(n.body) : n.type === 'CatchClause' ? bound(n.param)
      : n.type === 'SwitchStatement' ? n.cases.flatMap(c => declared(c.consequent)) : /^For/.test(n.type) ? declared([n.init || n.left].filter(x => x && x.type === 'VariableDeclaration')) : n.type === 'ClassExpression' && n.id ? [n.id.name] : [];
    const at = own.length ? [new Set(own), ...scopes] : scopes;
    for (const k in n) if (k !== 'loc' && !(fn && k === 'id')) walk(n[k], at, inside || fn, k, n);
  })(ast.body, [], false, '', { type: '' });
  return { has: new Map(ast.body.flatMap(s => declared([s]).map(name => [name, s]))), says };
}

test('every name an app says is there when it runs', () => {
  const said = page.said(), all = new Map(['', ...page.apps()].map(id => [id, names(page.sent(id).toString())])), of = new Map([...all].flatMap(([id, x]) => [...x.has.keys()].map(n => [n, id]))), wrong = [];
  const say = (id, name, what) => { const w = page.sentAt(all.get(id).says.get(name).line, id); wrong.push((w ? w.file + ':' + w.line : whose(id)) + ' ' + what); };
  for (const [id, { says }] of all) {
    const with$ = new Set(), add = x => { if (!with$.has(x)) { with$.add(x); (said.needs[x] || []).forEach(add); } }; if (id) add(id);
    const used = new Set();
    for (const [name, { early }] of says) { const from = of.get(name); if (from === undefined || !from || from === id) continue; used.add(from);
      if (!id) say(id, name, 'says ' + name + ' of app ' + from + ', which may not have come: call it late, or let the app say it (page/start.js: beats, leaving, holds, backs)');
      else if (!with$.has(from)) say(id, name, 'says ' + name + ' of app ' + from + ': call it late, move it to page/alike.js, or add "' + from + '" to what "' + id + '" needs in page/needs.json');
      else if (early) say(id, name, 'says ' + name + ' of app ' + from + ' as it is loaded, when that one may not have come'); }
    for (const x of said.needs[id] || []) if (!used.has(x)) wrong.push('page/needs.json: ' + id + ' says no name of ' + x + ' any more');
  }
  assert.deepStrictEqual(wrong, []);
  // what is called late is a function an app has, and every page has the app that draws it
  const late = [...page.code().matchAll(/(?:(?<![\w$.])late\(|const OPENS = \{)([^)}]*)/g)].map(m => (m[0].startsWith('late') ? [m[0], m[1].split(',')[0]] : m)).flatMap(m => [...m[1].matchAll(/'([\w$]+)'/g)].map(x => x[1])), pages = [.../const APP_VIEWS = \{([^}]*)\}/.exec(page.code())[1].matchAll(/(\w+):/g)].map(m => m[1]);
  assert.deepStrictEqual([...new Set(late)].filter(n => !said.calls[n] && !['listing', 'booking'].includes(n)), [], 'called late, and no app has it at its top');
  for (const [n, id] of Object.entries(said.calls)) { const s = all.get(id).has.get(n), d = s.declarations && s.declarations.find(x => x.id.name === n); assert.ok(/Function/.test(s.type) || /Function|CallExpression/.test(d.init.type), n + ' is no function'); }
  assert.deepStrictEqual(pages.filter(v => !said.views[v] && !['operations', 'financials'].includes(v)), [], 'pages that no part draws');      // (those two are nothing but their tabs)
  // each is a script at the top of the page: a name the browser has there already would take its place
  const theirs = new Set('window document navigator location history localStorage sessionStorage caches screen self top parent opener origin name status event external closed length frames open close stop find print focus blur alert confirm prompt scroll moveTo fetch performance chrome google crypto indexedDB menubar toolbar'.split(' '));
  assert.deepStrictEqual([...of.keys()].filter(n => theirs.has(n) || n in globalThis), [], 'names a browser has already');
});

test('an app comes once, with what it needs, and hands over what is called of it', async () => {
  const asked = [], listens = {}, bar = [], toasts = [], reloads = []; let again = 'navigate', answer = 200;
  class Element { constructor(attrs = {}, up = null) { this.attrs = attrs; this.parentElement = up; this.isConnected = true; this.heard = []; } getAttributeNames() { return Object.keys(this.attrs); } dispatchEvent(e) { this.heard.push(e.type); } remove() {} requestSubmit() { this.heard.push('submit'); } }
  const box = vm.createContext({ Element, MouseEvent: class { constructor(type) { this.type = type; } }, Event: class { constructor(type) { this.type = type; } }, performance: { now: () => 100, getEntriesByType: () => [{ type: again }] }, location: { reload: () => reloads.push(1) }, Tx: (h, t) => t, LEGEND: { look: 'main-1c.900' }, toast: t => toasts.push(t), pageBar: on => bar.push(on), views: {}, fetch: async () => ({ status: answer }),
    document: { createElement: () => new Element(), head: { appendChild: s => asked.push(s) }, querySelector: () => null, addEventListener: (kind, f) => { listens[kind] = f; } },
    window: { MENCH_PARTS: { v: { 1: 'a', 2: 'b', 3: 'd' }, css: ['2'], views: { tasks: '1', home: '3' }, calls: { taskOpen: '1' }, press: { 'data-task': '1' }, needs: { 1: ['2'], 2: ['1'] } } } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'bring.js'), 'utf8'), box); const run = code => vm.runInContext(code, box), tick = () => new Promise(done => setImmediate(done));
  // called twice before it is there: asked for once, and what it needs with it
  let there = false; const both = Promise.all([run("late('taskOpen', 'a')"), run("late('taskOpen', 'b')")]); both.then(() => { there = true; }); await tick(); const [worn] = asked.splice(asked.findIndex(s => s.href), 1); assert.deepStrictEqual(asked.map(s => s.src), ['/app.1.js?v=a', '/app.2.js?v=b']);
  assert.deepStrictEqual([worn.rel, worn.href], ['stylesheet', '/app.2.css?v=b-1c.900'], 'its styles come with its code, in the colors of now');
  run("came('2', {})"); asked[1].onload(); run("came('1', { taskOpen: x => 'opened ' + x }); views.tasks = () => 'the tasks'"); asked[0].onload(); await tick(); await tick(); assert.ok(!there, 'nothing is drawn before its styles are there'); worn.onload(); assert.deepStrictEqual(await both, ['opened a', 'opened b']); assert.deepStrictEqual(bar, [true, true, false, false]);
  assert.strictEqual(await run("viewAt('tasks').then(v => v())"), 'the tasks'); assert.strictEqual(asked.length, 2, 'it is here, and nothing is asked again');
  // an address nobody draws is the home page
  const home = run("viewAt('nowhere')"); await tick(); run("came('3', {}); views.home = 'home'"); asked[2].onload(); assert.strictEqual(await home, 'home');
  // one that does not come is said, and asked for again the next time; one of another day loads the page anew, but not over and over
  run("PARTS.v[4] = 'e'; PARTS.calls.other = '4'"); const fails = async () => { const no = run("late('other')").then(() => 'came', e => e.message); await tick(); await asked[asked.length - 1].onerror(); await tick(); return Promise.race([no, new Promise(done => setTimeout(done, 5, 'waits'))]); };
  answer = 502; assert.strictEqual(await fails(), 'The server did not answer'); assert.deepStrictEqual(toasts, ['The server did not answer']); answer = 409; again = 'reload'; assert.match(await fails(), /was updated/); assert.deepStrictEqual(reloads, []); again = 'navigate'; assert.strictEqual(await fails(), 'waits'); assert.deepStrictEqual(reloads, [1]);
  // a press on what an app answers is held until it is there, and given again; one on anything else is nobody's business here
  run("HERE.delete('1'); coming.delete('1')"); const at = asked.length, row = new Element({ 'data-task': 'x' }), inside = new Element({}, row), press = on => { const e = { type: 'click', target: on, stopped: 0, preventDefault() { this.stopped++; }, stopImmediatePropagation() { this.stopped++; } }; listens.click(e); return e.stopped; };
  assert.strictEqual(press(new Element({ 'data-else': '' })), 0); assert.strictEqual(press(inside), 2); await tick(); assert.strictEqual(asked.length, at + 1); run("came('1', {})"); asked[at].onload(); await tick(); await tick(); assert.deepStrictEqual(inside.heard, ['click']); assert.strictEqual(press(inside), 0, 'the app hears the next one itself');
});
