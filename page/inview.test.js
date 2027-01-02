// https://mench.com/@31777 Views
// The line over an app that says what is in play in it, and what is in view: an intent counts as seen and its videos play, those of a document play and count nothing, and no video asks for its file before it is nearly on screen (page/inview.js). No browser: what the page asks of one is stood in for.
// What Mench is, in full: https://mench.com/about
// Run: node page/inview.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, 'inview.js'), 'utf8'), only = src.slice(0, src.indexOf('  // drawnPage:'));
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };

// a page with these elements on it. Each says which selectors it answers to, and the videos in it
function page(els) {
  const eyes = [], sent = [], all = els.flatMap(e => [e, ...(e.videos || [])]);
  class Eye { constructor(act, how) { Object.assign(this, { act, how, on: new Set() }); eyes.push(this); } observe(x) { this.on.add(x); } unobserve(x) { this.on.delete(x); } }
  const has = (e, sel) => sel.split(', ').some(s => e.is.includes(s)), body = { matches: () => false, querySelectorAll: sel => all.filter(e => has(e, sel)) };
  for (const e of els) Object.assign(e, { matches: sel => has(e, sel), querySelectorAll: () => e.videos || [], dataset: e.dataset || {} });
  vm.runInNewContext(only + '\nthis.inView = inView;', { window: { matchMedia: () => ({ matches: false }), innerHeight: 800 }, document: { body, hidden: false, addEventListener() {}, contains: () => true }, MutationObserver: class { observe() {} }, IntersectionObserver: Eye, ME: { id: 5 }, post: (at, b) => { sent.push([at, b.intent]); return Promise.resolve(); }, Date, Map });
  const eye = near => eyes.find(e => !!(e.how && e.how.rootMargin) === near), see = (near, e, ratio) => eye(near).act([{ target: e, isIntersecting: ratio > 0, intersectionRatio: ratio, intersectionRect: { height: 0 } }]);
  return { eye, see, sent };
}
const video = () => ({ is: ['video[preload=none]'], paused: true, preload: 'none', dataset: {}, played: 0, matches: () => false, closest: () => null, play() { this.played++; this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } });

test('an intent that is half on screen counts as seen, once, and its video plays until it leaves', () => {
  const v = video(), p = { is: ['article.intent[data-go]'], dataset: { go: '/GrindTheBeans' }, videos: [v] }, w = page([p]);
  w.see(false, p, 0.6); w.see(false, p, 0.8); assert.deepStrictEqual(w.sent, [['/api/seen', 'GrindTheBeans']]); assert.ok(v.played && !v.paused); w.see(false, p, 0); assert.ok(v.paused);
});
test('the video of a part of a document plays as the part is read, and nothing counts as seen by it', () => {
  const v = video(), s = { is: ['section[data-dintentof]'], dataset: { dintentof: 'grindthebeans' }, videos: [v] }, w = page([s]);
  assert.ok(w.eye(false).on.has(s)); w.see(false, s, 0.7); assert.ok(v.played); assert.deepStrictEqual(w.sent, []);
});
test('a video asks for nothing of its file until it is nearly on screen', () => {
  const v = video(), w = page([{ is: [], videos: [v] }]); assert.ok(w.eye(true).on.has(v)); assert.strictEqual(v.preload, 'none');
  w.see(true, v, 0); assert.strictEqual(v.preload, 'none'); w.see(true, v, 0.01); assert.strictEqual(v.preload, 'metadata'); assert.ok(!w.eye(true).on.has(v));
  const draws = fs.readFileSync(path.join(__dirname, 'renderers.js'), 'utf8'); for (const m of draws.matchAll(/<video src="' \+ esc\(f\.url\) \+ '[^>]*>/g)) assert.ok(/preload="none"|autoplay/.test(m[0]), 'every video of an intent is drawn so: ' + m[0]);
});
test('what is in play in an app is said in one line, as is what an app says itself of a loop, and to nobody who was not given that', () => {
  const part = src.slice(src.indexOf('  const plays = new Map()'), src.indexOf('  // The bar at the very top while a page is read')), put = [], head = { insertAdjacentHTML: (where, html) => put.push(html) }, main = { querySelector: sel => (sel === '.head' ? head : null) }; let may = false, asked = 0;
  const on = { given: () => may, appOf: () => 'Tasks', overOf: () => '', tabsOf: () => [], partsOf: () => [], partAt: () => '', nums: { mark: 1, first: 1 }, plainly: x => x, ask: async () => { asked++; return { ok: true, n: 9, loops: 2, goals: 1, agents: 97, waits: 2 }; }, $: () => main, turn: 1, document: { addEventListener() {} }, route: () => ['tasks'], late: async () => '', icon: x => '<i>' + x + '</i>', pic: x => '<i>' + x + '</i>', n: String, Hx: (k, t, ...a) => { let i = 0; return t.replace(/\{(\w*)\}/g, (m, w) => w || a[i++]); }, Map, Set, Date, Object };
  vm.runInNewContext(part + '\nthis.skillBar = skillBar; this.linkedLine = linkedLine;', on); on.skillBar('tasks', 1); assert.deepStrictEqual([asked, put, on.linkedLine('2 loops', '<ul></ul>')], [0, [], ''], 'whoever may not see it is told nothing, and nothing is asked for them');
  may = true; assert.match(on.linkedLine('2 loops', '<ul></ul>'), /^<details class="skbar"><summary><span class="skbars"><span>2 loops<\/span><\/span><i>chevron-down<\/i><\/summary><ul><\/ul><\/details>$/);
  on.skillBar('tasks', 1).then(() => { const says = (put.pop() || '').replace(/<i>\w+<\/i> /g, '').replace(/<[^>]*>/g, '|').replace(/\|+/g, '|'); try { assert.strictEqual(says, '|6 skills|2 loops|1 goal|in play|2 more wait for your yes|97 agents work with it|chevron-down|'); } catch (e) { console.error('FAILED: the line over an app\n  ' + e.stack); process.exitCode = 1; } });
  // the numbers an app goes by are counted in the same line, and an app with nothing else in play has its line by them
  const put2 = [], on2 = { ...on, given: () => true, ask: async () => ({ ok: true, n: 0, nums: 12 }), $: () => ({ querySelector: sel => (sel === '.head' ? { insertAdjacentHTML: (where, html) => put2.push(html) } : null) }) }; vm.runInNewContext(part + '\nthis.skillBar = skillBar;', on2);
  on2.skillBar('tasks', 1).then(() => { const says = (put2.pop() || '').replace(/<i>\w+<\/i> /g, '').replace(/<[^>]*>/g, '|').replace(/\|+/g, '|'); try { assert.strictEqual(says, '|12 numbers|in play|chevron-down|'); } catch (e) { console.error('FAILED: the numbers in the line over an app\n  ' + e.stack); process.exitCode = 1; } });
  const css = fs.readFileSync(path.join(__dirname, '..', 'web', 'styles.css'), 'utf8'), line = /^\.skbars \{([^}]*)\}/m.exec(css)[1]; assert.match(line, /white-space: nowrap/); assert.match(line, /overflow: hidden/); assert.ok(!/wrap: wrap/.test(line), 'one line at every width');
});
console.log('in view: ' + passed + ' tests passed');
