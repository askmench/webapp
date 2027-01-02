// How an open page stays current (page/current.js): what it asks, what it reads again, and when it asks once more. Run: node --test page/current.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'current.js'), 'utf8').split("  window.addEventListener('pageshow'")[0], soon = () => new Promise(r => setImmediate(r)), rests = async n => { for (let i = 0; i < n; i++) await soon(); };

/* a page with the parts that staying current needs: `at` what it is, `shows` what it says it shows, `marks` what its answers were marked with. Its questions are answered by hand (p.asks), and its clock is turned by hand (p.timers) */
function page({ name = 'tasks', shows = ['/api/tasks'], me = { id: 1 }, marks = { '/api/tasks': 'a' }, busy = () => false } = {}) {
  const p = { asks: [], timers: [], reads: [], counted: 0, shownOver: 0, overReads: 0, over: [], html: 'as it was', text: 'answer 1', hidden: false }, heard = {};
  const box = { addEventListener: (ev, f) => { heard[ev] = f; }, querySelector: () => null, get hidden() { return p.hidden; }, activeElement: null, title: '' };
  const question = (path, head, signal) => new Promise((done, no) => { const q = { path, head, answer: async o => { done(o); await rests(8); } }; if (signal) signal.addEventListener('abort', () => { q.left = true; no(new Error('left')); }); p.asks.push(q); });
  const over = Object.assign(() => { p.overReads++; if (p.overMarks) p.marks.set('/api/tasks/One', p.overMarks); return Promise.resolve(); }, { shows: () => p.over });
  const has = { window: { MENCH_PULSE: '10', addEventListener() {}, getSelection: () => '', scrollY: 0 }, document: box, $: () => ({ contains: () => false }), ME: me, SITE: { name: 'Mench' }, route: () => [name, ''], nums: { mark: 1 }, numsWaiting: () => ({ tasks: 4 }), menuNums: () => { p.counted++; },
    marks: p.marks = new Map(Object.entries(marks)), pfToday: () => '2027-01-01', plainly: encodeURIComponent, asked: h => h, overs: [over], holds: [f => busy(f)], CURRENT: new Set(['bulkeditor']), turn: 1, changedSince: () => false, watchMore() {}, skillBar() {}, tabsDrawn() {}, drawPage: h => { p.html = h; }, menuDraw() {}, backdrop() {}, onPicture() {}, saidIn() {}, render() {}, Tx: (h, t) => t,
    ask: path => (path === '/api/pulse' ? question(path) : Promise.resolve(path === '/api/me' ? { entity: me } : null)), fetch: async (path, { headers, signal }) => { const a = await question(path, JSON.parse(decodeURIComponent(headers['x-mench-shows'])), signal); return { ok: !!a, json: async () => a }; },
    setTimeout: (f, ms) => { p.timers.push({ f, ms }); return p.timers.length; }, clearTimeout: id => { if (id) p.timers[id - 1].off = true; }, setInterval: f => { p.beat = f; }, AbortController };
  const view = async () => { p.reads.push(name); has.heard$.push(p.text); if (p.newMark) p.marks.set('/api/tasks', p.newMark); return p.text; }; view.shows = shows && (() => shows); has.heard$ = []; has.views = { [name]: view };
  const code = 'let ready = null, heard = heard$, read = "answer 1", grown = false, shown = null, LEGEND = { mark: "words" };\n' + src.replace('said = heard = []', 'said = heard = heard$ = []') + '\nreturn { sync, syncNow, waitAnew, waitNoMore, waitNums, waits, stale: () => stale, stales: v => { stale = v; } };';
  has.viewAt = async () => view; Object.assign(p, new Function(...Object.keys(has), code)(...Object.values(has)));
  p.waits.read = Date.now();      // (it was just drawn: page/inview.js)
  p.next = async () => { const t = [...p.timers].reverse().find(x => !x.off && !x.gone); if (!t) return null; t.gone = true; t.f(); await rests(4); return t.ms; }; p.last = () => p.asks[p.asks.length - 1]; return p;
}
const says = (more = {}) => ({ v: '11', n: 1, l: 'words', anew: [], nums: false, ...more });

test('a page that says what it shows asks once, with the mark of each answer, and waits; the beat asks nothing beside it', async () => {
  const p = page(); p.sync(); await rests(4); assert.strictEqual(p.asks.length, 1); assert.strictEqual(p.last().path, '/api/pulse?wait=20'); assert.deepStrictEqual(p.last().head, { v: '10', n: 1, l: 'words', day: '2027-01-01', shows: [['/api/tasks', 'a']], nums: { tasks: 4 } });
  p.beat(); await rests(4); assert.strictEqual(p.asks.length, 1); await p.last().answer(says()); assert.deepStrictEqual([p.reads.length, p.counted], [0, 0], 'others wrote what this page does not show');
  const old = page(); old.waits.read = Date.now() - 61000; old.sync(); await rests(4); await old.last().answer(says()); assert.strictEqual(old.reads.length, 1, 'but once a minute it is read all the same');
});
test('it is read again once one of its addresses answers otherwise, and asks once more as soon as that is there', async () => {
  const p = page(); p.sync(); await rests(4); Object.assign(p, { text: 'answer 2', newMark: 'b' }); await p.last().answer(says({ anew: ['/api/tasks'] })); assert.deepStrictEqual([p.reads.length, p.html, p.stale()], [1, 'answer 2', false]); assert.strictEqual(await p.next(), 300); assert.deepStrictEqual(p.last().head.shows, [['/api/tasks', 'b']]); assert.strictEqual(p.last().head.v, '11');
});
test('a number that is another is counted again, and the page is left alone', async () => {
  const p = page(); p.sync(); await rests(4); await p.last().answer(says({ nums: true })); assert.deepStrictEqual([p.counted, p.reads.length], [1, 0]); assert.strictEqual(await p.next(), 300);
});
test('what only a window over the page shows is read for that window alone', async () => {
  const p = page({ marks: { '/api/tasks': 'a', '/api/tasks/One': 'x' } }); p.over = ['/api/tasks/One']; p.overMarks = 'y'; p.sync(); await rests(4); assert.deepStrictEqual(p.last().head.shows.map(x => x[0]), ['/api/tasks', '/api/tasks/One']); await p.last().answer(says({ anew: ['/api/tasks/One'] })); assert.deepStrictEqual([p.overReads, p.reads.length], [1, 0]); assert.strictEqual(await p.next(), 300);
  const q = page({ marks: { '/api/tasks': 'a', '/api/tasks/One': 'x' } }); q.over = ['/api/tasks/One']; q.newMark = 'b'; q.sync(); await rests(4); await q.last().answer(says({ anew: ['/api/tasks'] })); assert.deepStrictEqual([q.overReads, q.reads.length], [0, 1], 'and the list without the window');
});
test('where somebody is busy on it, it is not read, and is asked about with the next beat, as it was before', async () => {
  let busy = true; const p = page({ busy: () => busy }); p.sync(); await rests(4); await p.last().answer(says({ anew: ['/api/tasks'] })); assert.deepStrictEqual([p.reads.length, p.stale(), await p.next()], [0, true, null]); busy = false; p.newMark = 'b'; p.text = 'answer 2';
  p.beat(); await rests(4); assert.strictEqual(p.last().path, '/api/pulse'); await p.last().answer({ v: '11', n: 1, l: 'words' }); assert.deepStrictEqual([p.reads.length, p.html, p.stale()], [1, 'answer 2', false]);
});
test('an address whose answer stays the same though the server says it is another is asked about with the beat, and not again and again', async () => {
  const p = page(); p.sync(); await rests(4); await p.last().answer(says({ anew: ['/api/tasks'] })); assert.strictEqual(p.reads.length, 1); assert.strictEqual(await p.next(), null);
});
test('a page that does not say what it is made of waits too, and is read again once anything was written', async () => {
  const p = page({ name: 'projects', shows: null }); p.sync(); await rests(4); assert.deepStrictEqual(p.last().head.shows, []); await p.last().answer(says()); assert.strictEqual(p.reads.length, 1); assert.strictEqual(await p.next(), 300); await p.last().answer(says()); assert.strictEqual(p.reads.length, 1, 'nothing was written since');
});
test('whoever is not signed in, and a page one of whose answers has no mark, asks as before', async () => {
  const v = page({ me: null }); v.sync(); await rests(4); assert.strictEqual(v.last().path, '/api/pulse'); await v.last().answer({ v: '11', l: 'words' }); assert.strictEqual(v.reads.length, 1); assert.strictEqual(await v.next(), null);
  const p = page({ marks: { '/api/tasks': '' } }); p.sync(); await rests(4); assert.strictEqual(p.last().path, '/api/pulse');
});
test('a question is let go of as the page is left or read again now, and asked anew once an address of it was read elsewhere', async () => {
  const p = page(); p.sync(); await rests(4); const first = p.last(); p.waitNoMore(); await rests(6); assert.ok(first.left); assert.strictEqual(await p.next(), null, 'nobody asks for it again');
  p.sync(); await rests(4); const had = p.last(); p.marks.set('/api/tasks', 'c'); p.waitAnew('/api/elsewhere'); await rests(4); assert.ok(!had.left); p.waitAnew('/api/tasks'); await rests(6); assert.ok(had.left); assert.strictEqual(await p.next(), 200); assert.deepStrictEqual(p.last().head.shows, [['/api/tasks', 'c']]);
  const now = p.last(); p.syncNow(); await rests(8); assert.ok(now.left); assert.strictEqual(p.last().path, '/api/pulse');
});
test('a server that answers at once and says nothing new is not asked again at once, nor is one that does not answer; a page out of sight asks nothing', async () => {
  const p = page(); p.sync(); await rests(4); await p.last().answer(says({ v: '10' })); assert.strictEqual(await p.next(), null); p.beat(); await rests(4); await p.last().answer(null); assert.strictEqual(await p.next(), null); const n = p.asks.length; p.hidden = true; p.beat(); await rests(4); assert.strictEqual(p.asks.length, n);
});
