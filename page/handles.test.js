// https://mench.com/@3898679 Interface
// A handle that a page shows leads to its entity (page/handles.js), and which names the server says are entities. What Mench is, in full: https://mench.com/about
// Run: node page/handles.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
let passed = 0; const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n ', e); process.exitCode = 1; } };

/* A page as small as the part needs one: elements, texts, and the few selectors it asks by */
const one = (el, s) => { const m = /^([a-z]*)((?:\.[\w-]+|\[[^\]]+\]|:not\([^)]+\))*)$/.exec(s); assert.ok(m, 'a selector this page does not read: ' + s); if (m[1] && el.nodeName !== m[1].toUpperCase()) return false;
  return (m[2].match(/\.[\w-]+|\[[^\]]+\]|:not\([^)]+\)/g) || []).every(x => { if (x[0] === '.') return el.className.split(' ').includes(x.slice(1)); if (x[0] === ':') return !one(el, x.slice(5, -1));
    const [, k, how, v] = /^\[([\w-]+)(?:(\^?=)"?([^"\]]*)"?)?\]$/.exec(x), at = el.getAttribute(k); return at !== null && (!how || (how === '=' ? at === v : at.startsWith(v))); }); };
class Text { constructor(s) { this.nodeType = 3; this.nodeName = '#text'; this.nodeValue = s; } get textContent() { return this.nodeValue; } }
class Element {
  constructor(tag, at = {}, kids = []) { this.nodeType = 1; this.nodeName = this.tagName = tag.toUpperCase(); this.at = { ...at }; this.children = []; this.append(...kids); const of = k => 'data-' + k; this.dataset = new Proxy({}, { get: (_, k) => this.at[of(k)], set: (_, k, v) => { this.at[of(k)] = String(v); return true; } }); }
  append(...kids) { for (const k of kids) { const x = typeof k === 'string' ? new Text(k) : k; x.of = this; this.children.push(x); } }
  getAttribute(k) { return this.at[k] === undefined ? null : this.at[k]; }
  get className() { return this.at.class || ''; } set className(v) { this.at.class = v; }
  get href() { return this.at.href || ''; } set href(v) { this.at.href = v; } get origin() { return /^https?:/.test(this.href) ? new URL(this.href).origin : 'https://mench.com'; }
  set draggable(v) { this.at.draggable = String(v); } get id() { return this.at.id || ''; }
  set textContent(v) { this.children = []; this.append(v); } get textContent() { return this.children.map(k => k.textContent).join(''); }
  matches(s) { return s.split(', ').some(x => one(this, x)); }
  closest(s) { for (let e = this; e; e = e.of) if (e.matches(s)) return e; return null; } // eslint-disable-line
  *all() { for (const k of this.children) if (k.nodeType === 1) { yield k; yield* k.all(); } }
  querySelectorAll(s) { return [...this.all()].filter(e => e.matches(s)); } querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  contains(x) { for (let e = x; e; e = e.of) if (e === this) return true; return false; }
  close() { this.shut = true; }
}
const sib = x => { const all = x.of ? x.of.children : [], i = all.indexOf(x); return all[i + 1] || null; };
for (const C of [Text, Element]) Object.defineProperties(C.prototype, { nextSibling: { get() { return sib(this); } }, parentElement: { get() { return this.of || null; } }, isConnected: { get() { let e = this; while (e.of) e = e.of; return e.nodeName === 'BODY'; } } });
Text.prototype.replaceWith = Element.prototype.replaceWith = function (...kids) { const all = this.of.children, i = all.indexOf(this); all.splice(i, 1, ...kids.map(k => { const x = typeof k === 'string' ? new Text(k) : k; x.of = this.of; return x; })); };
const el = (tag, at, ...kids) => new Element(tag, at, kids), html = x => x.nodeType === 3 ? x.nodeValue : '<' + x.nodeName.toLowerCase() + ['class', 'href', 'data-glance'].filter(k => x.at[k] !== undefined).map(k => ' ' + k + '="' + x.at[k] + '"').join('') + '>' + x.children.map(html).join('') + '</' + x.nodeName.toLowerCase() + '>';

// the part, on a page of its own: `held` are the names Mench holds, `asked` what the page asked the server, `went` where a press led
const src = fs.readFileSync(path.join(__dirname, 'handles.js'), 'utf8');
function page(held = [], flex = () => false, fails = 0) {
  const body = el('body', {}), asked = [], went = [], on = {}, soon = [], heard = [];
  const texts = root => { const out = []; (function walk(x) { for (const k of x.children) if (k.nodeType === 3) out.push(k); else walk(k); })(root); let i = -1; return { nextNode: () => !!out[++i], get currentNode() { return out[i]; } }; };
  const world = { document: { body, createElement: t => new Element(t), createTreeWalker: texts, addEventListener: (k, f) => { on[k] = f; } }, window: { open: to => went.push('beside ' + to) }, location: { origin: 'https://mench.com', pathname: '/feed' }, NodeFilter: { SHOW_TEXT: 4 },
    MutationObserver: class { constructor(f) { heard.push(f); } observe() {} }, getComputedStyle: x => ({ display: flex(x) ? 'flex' : 'block' }), setTimeout: f => { soon.push(f); return soon.length; }, low: v => String(v || '').toLowerCase(), go: to => went.push(to),
    ask: async to => { asked.push(to.split('name=')[1]); return fails-- > 0 ? null : { ok: true, handles: to.split('name=')[1].split(',').filter(x => held.includes(x)) }; }, Map, Set, Date, String };
  vm.runInNewContext(src, world);
  const draw = async (...kids) => { body.append(...kids); heard[0]([{ addedNodes: kids }]); while (soon.length) { soon.shift()(); await new Promise(r => setImmediate(r)); } return kids.map(html).join(''); };
  const press = (x, more = {}, kind = 'click') => { const e = { target: x, button: kind === 'click' ? 0 : 1, preventDefault() { e.held = true; }, stopImmediatePropagation() { e.alone = true; }, ...more }; on[kind](e); return e; };
  return { body, asked, went, draw, press };
}
const face = h => el('a', { href: '/@' + h }, 'A'), LINK = (h, says = '@' + h) => '<a class="at" href="/@' + h + '">' + says + '</a>', PRESS = (h, says = '@' + h) => '<span class="at" data-glance="@' + h + '">' + says + '</span>';

(async () => {
  await test('a handle beside a name is a link, and the server is not asked about a name the page leads to already', async () => {
    const p = page(); assert.strictEqual(await p.draw(el('div', { class: 'card' }, face('Ana'), el('b', {}, 'Ana Reyes'), el('span', {}, '@Ana · 2h'))), '<div class="card"><a href="/@Ana">A</a><b>Ana Reyes</b><span>' + LINK('Ana') + ' · 2h</span></div>'); assert.deepStrictEqual(p.asked, []);
  });
  await test('of any other the server is asked once, whatever goes by no name stays a word, and is not asked about again for a while', async () => {
    const p = page(['ben', 'crew']); assert.strictEqual(await p.draw(el('p', {}, 'Given to @Ben, @nobody and ;@Crew.'), el('p', {}, '@ben')), '<p>Given to ' + LINK('Ben') + ', @nobody and ' + LINK('Crew', ';@Crew') + '.</p><p>' + LINK('ben') + '</p>');
    assert.deepStrictEqual(p.asked, ['ben,nobody,crew']); assert.strictEqual(await p.draw(el('p', {}, '(@Nobody, @Ben)')), '<p>(@Nobody, ' + LINK('Ben') + ')</p>'); assert.strictEqual(p.asked.length, 1);
  });
  await test('where the server does not answer, a name waits and is asked for again, unless what said it is gone', async () => {
    const p = page(['ana'], undefined, 1); assert.strictEqual(await p.draw(el('p', {}, 'by @Ana')), '<p>by ' + LINK('Ana') + '</p>'); assert.deepStrictEqual(p.asked, ['ana', 'ana']);
    const other = page(['ana'], undefined, 1), x = el('p', {}, 'by @Ana'), later = other.draw(x); x.of = null; await later; assert.deepStrictEqual(other.asked, ['ana']);
  });
  await test('an email address, a name the search marked in part, a field, code and what is chosen from stay as they are', async () => {
    const p = page(['ana', 'example', 'example.com']); for (const x of [el('p', {}, 'ana@example.com'), el('p', {}, '@A', el('mark', {}, 'na')), el('p', {}, el('mark', {}, '@A'), 'na'), el('textarea', {}, '@Ana'), el('pre', {}, '@Ana'), el('select', {}, el('option', {}, '@Ana')), el('div', { role: 'option' }, el('small', {}, '@Ana')), el('p', { class: 'text' }, el('a', { class: 'at ref', href: '/@Ana' }, '@Ana'))]) { const was = html(x); assert.strictEqual(await p.draw(x), was); }
    for (const t of ['@Anaë came', '@Anaя', 'by @Anaé.']) { const x = el('p', {}, t), was = html(x); assert.strictEqual(await p.draw(x), was, 'a name ends where its word ends'); }
    assert.deepStrictEqual(p.asked, []);
  });
  await test('in a row that leads elsewhere a handle that stands by itself is a press of its own, and not the title of the row nor the middle of a sentence', async () => {
    const p = page(['ana']), row = (at, ...small) => el('a', at, el('b', {}, 'Ask @Ana'), ...small), was = '<b>Ask @Ana</b>';
    assert.strictEqual(await p.draw(row({ href: '/Hello' }, el('small', {}, '@Ana · 2h'))), '<a href="/Hello">' + was + '<small>' + PRESS('Ana') + ' · 2h</small></a>'); assert.strictEqual(await p.draw(row({ href: '/Hello' }, el('small', {}, 'thanks @Ana for it'))), '<a href="/Hello">' + was + '<small>thanks @Ana for it</small></a>');
    for (const at of [{ href: '/@Ana' }, { href: 'https://x.example/ana' }]) assert.ok(!(await p.draw(row(at, el('small', {}, '@Ana')))).includes('class="at"'), 'a row that leads there, or to another site');
    assert.strictEqual(await p.draw(el('a', { href: '/tasks' }, '@Ana')), '<a href="/tasks">@Ana</a>', 'a link that says nothing else');
  });
  await test('a button that opens something is such a row, and one that does something is not; a label is a link’s place, but for a choice', async () => {
    const p = page(['crew']), button = (at, tag = 'button') => el(tag, at, el('b', {}, 'Crew'), el('small', {}, '@Crew'));
    for (const at of [{ 'aria-expanded': 'false' }, { 'aria-haspopup': 'dialog' }]) assert.strictEqual(await p.draw(button(at)), '<button><b>Crew</b><small>' + PRESS('Crew') + '</small></button>');
    for (const at of [{}, { class: 'btn', 'aria-expanded': 'true' }]) assert.ok(!(await p.draw(button(at))).includes('class="at"')); assert.ok(!(await p.draw(el('label', {}, el('input', { type: 'checkbox' }), '@Crew'))).includes('class="at"')); assert.strictEqual(await p.draw(el('label', {}, 'Type @Crew to go on')), '<label>Type ' + LINK('Crew') + ' to go on</label>');
  });
  await test('where parts stand side by side, the text stays one of them', async () => {
    const p = page(['ana'], x => x.at.class === 'line'); assert.strictEqual(await p.draw(el('p', { class: 'line' }, el('i', {}), 'Sent to @Ana now')), '<p class="line"><i></i><span>Sent to ' + LINK('Ana') + ' now</span></p>');
  });
  await test('a press goes there and nothing else hears it; with a key held it opens beside, and so it does from a window that has something to fill in', async () => {
    const p = page(['ana']), at = (...over) => { const x = el('p', {}, 'by @Ana'), top = over.reduceRight((k, w) => (w.append(k), w), x); return p.draw(top).then(() => x.querySelector('[data-leads]')); };
    let e = p.press(await at()); assert.deepStrictEqual([p.went.splice(0), e.held, e.alone], [['/@Ana'], true, true]);
    e = p.press(await at(), { ctrlKey: true }); assert.deepStrictEqual([p.went.splice(0), e.held, e.alone], [[], undefined, true], 'the browser opens a link beside by itself');
    const row = el('a', { href: '/Hello' }, el('b', {}, 'Hello'), el('small', {}, '@Ana')); await p.draw(row); const inRow = row.querySelector('[data-leads]'); p.press(inRow); p.press(inRow, { metaKey: true }); p.press(inRow, {}, 'auxclick'); assert.deepStrictEqual(p.went.splice(0), ['/@Ana', 'beside /@Ana', 'beside /@Ana']);
    const shows = el('dialog', { id: 'dlg', open: '' }), fills = el('dialog', { id: 'dlg', open: '' }, el('input', {})), walk = el('dialog', { id: 'fx', open: '' }); for (const d of [shows, fills, walk]) p.press(await at(d));
    assert.deepStrictEqual([p.went.splice(0), shows.shut, fills.shut, walk.shut], [['/@Ana', 'beside /@Ana', 'beside /@Ana'], true, undefined, undefined]); const other = p.press(el('b', {}, 'Hello')); assert.deepStrictEqual([p.went, other.alone], [[], undefined], 'any other press is left alone');
  });

  await test('no other part of the page keeps anything of its own in what says where a handle leads', () => {
    const { files } = require('../pageparts'), root = path.join(__dirname, '..'); assert.deepStrictEqual(files().filter(f => f !== 'page/handles.js' && /data-leads|dataset\.leads/.test(fs.readFileSync(path.join(root, f), 'utf8'))), [], 'a press there would lead to an entity of that name');
  });
  await test('the server says which names an entity goes by today that the reader may see, a hundred at once at the most', async () => {
    const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), from = server.indexOf('    handles: async (site, me, arg)'), cut = server.slice(from, server.indexOf('\n    names: (site', from)), by = /const goesBy = async .*/.exec(server)[0], asked = [];
    const { handles } = new Function('mench', 'q', 'opensAny', 'FILE_SEEN', by + '\nreturn {' + cut + '};')({ entities: async (q, where) => { asked.push(where); return where.named.filter(h => h !== 'nobody').map(h => ({ h })); } }, null, me => !!(me && me.any), (a, id) => 'seen by ' + id), say = (me, name) => handles({}, me, () => name);
    assert.deepStrictEqual(await say({ id: 7 }, 'Ana,nobody,o\'x,,Ben_2'), { ok: true, handles: ['ana', 'ben_2'] }); assert.deepStrictEqual(await say(null, ''), { ok: true, handles: [] }); await say({ id: 1, any: true }, 'ana'); await say(null, Array.from({ length: 130 }, (_, i) => 'n' + i).join(','));
    assert.deepStrictEqual(asked.map(w => [w.named.length, w.if]), [[3, 'seen by 7'], [1, undefined], [100, 'seen by 0']]);
  });
  console.log(process.exitCode ? 'handles: some tests failed' : 'a handle leads to its entity: ' + passed + ' tests passed');
})();
