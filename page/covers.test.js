// The covers a site opens on, as the page draws them (page/covers.js). No browser. Run: node page/covers.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
const on = {}, asked = [], opened = [], over = { now: false }, document = { addEventListener: (what, fn) => { on[what] = fn; } }, calm = { now: false }, window = { matchMedia: () => ({ matches: calm.now }) }, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const say = (h, text, ...x) => text.replace(/\{\}/g, () => x.shift()), { coverTree, coverCard, coverList } = new Function('document', 'window', 'esc', 'Hx', 'num', 'icon', 'avatar', 'appOn', 'walkSoon', 'busy', 'late', read('page/covers.js') + '; return { coverTree, coverCard, coverList };')(document, window, esc, say, String, n => '<i>' + n + '</i>', u => '<u>' + esc(u.name) + '</u>', (app, h) => '/' + app + '/' + h, t => asked.push(t), () => over.now, (...x) => opened.push(x));
const by = { handle: 'Ann', name: 'Ann <b>', cover: '' }, tree = { hashtag: 'Guide', title: 'A "Guide" <i>', by, shape: [[0, 0], [0, 0, 1]] };

test('a tree is drawn within its cover: the first stands in the middle, its leaves share the width, and no two lie on one another', () => {
  for (const shape of [[], [[0]], [[0, 0], [0, 0, 1]], [Array(12).fill(0), [...Array(12).keys()], [...Array(12).keys()]], [[0, 0, 0], [1, 1, 2], [0], [0], [0]]]) {
    const at = coverTree(shape); assert.strictEqual(at.length, 1 + shape.flat().length); assert.ok(at.every(x => x.x - x.r / 2 >= 0 && x.x + x.r / 2 <= 300 && x.y - x.r / 2 >= 0 && x.y + x.r / 2 <= 200), 'over the words: ' + JSON.stringify(shape)); assert.ok(Math.abs(at[0].x - 150) < 40);
    for (let level = 1; level <= shape.length; level++) { const row = at.filter(x => x.level === level).sort((a, b) => a.x - b.x); row.slice(1).forEach((x, i) => assert.ok(x.x - row[i].x > (x.r + row[i].r) / 2, 'two on one another')); }
  }
});
test('a cover is one link that begins its tree, and says no more than it knows', () => {
  const html = coverCard(tree, 0); assert.ok(html.startsWith('<a class="cover grown" href="/slide/Guide" data-cover="Guide"><svg')); assert.strictEqual((html.match(/<a\b/g) || []).length, 1); assert.ok(html.includes('<b>A "Guide" &lt;i></b>'.replace(/"/g, '&quot;')) && html.includes('<u>Ann &lt;b></u>') && !html.includes('started') && !html.includes('cvs'));
  assert.ok(coverCard({ ...tree, began: 1 }, 0).includes('<small>1 person started</small>')); assert.ok(coverCard({ ...tree, began: 65, line: 'What it is' }, 0).includes('<span class="cvs">What it is</span>') && coverCard({ ...tree, began: 65 }, 0).includes('65 people started'));
});
test('one with a picture shows it: a photo below the first line as it comes near, a film without its sound and not before it is in view', () => {
  const pic = (kind, i) => coverCard({ ...tree, shape: undefined, pic: { url: 'https://x.test/a"b.jpg', kind } }, i); assert.ok(/^<a class="cover" [^>]*><img class="cvpic" src="https:\/\/x\.test\/a&quot;b\.jpg" alt="" decoding="async">/.test(pic('photo', 0))); assert.ok(pic('photo', 4).includes(' loading="lazy">'));
  assert.ok(/<video class="cvpic" [^>]*muted loop playsinline preload="none"/.test(pic('video', 0))); assert.ok(coverList([tree, tree]).split('class="cover ').length === 3); assert.ok(coverList([tree, tree]).includes('--of: 2"') && coverList(Array(8).fill(tree)).includes('--of: 4"'), 'fewer than four share the line'); assert.ok(/SEL = '[^']*, a\.cover'/.test(read('page/inview.js')), 'it plays as it comes into view');
});
test('a press opens the tree over the page, and with a key held the link leads to it in a tab of its own', () => {
  const press = (more = {}, a = { dataset: { cover: 'Guide' } }) => { let held = false; on.click({ target: { closest: () => a }, button: 0, preventDefault: () => { held = true; }, stopPropagation() {}, ...more }); return held; };
  assert.deepStrictEqual([press(), opened], [true, [['focusOpen', 'Guide']]]); for (const more of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) assert.ok(!press(more)); assert.ok(!press({}, null)); over.now = true; assert.ok(!press(), 'nor while a window is open over it'); assert.strictEqual(opened.length, 1);
});
test('its tree is asked for as the pointer comes to it, once; a finger asks as it presses', () => {
  const a = { dataset: { cover: 'Guide' } }, e = (x, pointerType = 'mouse') => on.pointerover({ target: { closest: () => x }, pointerType }); e(a); e(a); e(null); e(a, 'touch'); assert.deepStrictEqual(asked, ['Guide']); e(null); e(a); assert.deepStrictEqual(asked, ['Guide', 'Guide']);
  const v = { matches: s => s === 'video.cvpic', paused: true, duration: 30, currentTime: 0 }; on.loadedmetadata({ target: v }); assert.strictEqual(v.currentTime, 0); calm.now = true; on.loadedmetadata({ target: v }); assert.strictEqual(v.currentTime, 20, 'where less motion is asked for it stands still on a moment that shows something');
});
console.log('covers: ' + passed + ' tests passed');
