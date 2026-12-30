// https://mench.com/@3898679 Interface
// Icons (page/icons.js): drawn from the small set until Font Awesome's kit has come, each saying which of the kit's it stands for; and then that one takes its place, with nothing asked of the server
// again. Run: node page/icons.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, 'icons.js'), 'utf8');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), tick = () => new Promise(done => setTimeout(done, 5));
// a page with these drawings on it; `render` is not there, so a drawing anew would fail
function page(drawn = []) {
  const W = { iconlock: { handle: 'IconLock', cover: 'far fa-key' }, tasks: { handle: 'tasks', cover: 'far fa-square-check fa-sharp' }, wild: { handle: 'Wild', cover: 'far fa-deer rotate-90' }, warm: { handle: 'Warm', cover: 'fas fa-key appender_4230' } }, later = [], w = { MENCH_ICONS: { key: [512, 512, 'M1'], 'square-check': [448, 512, 'M2'], box: [1, 1, 'M3'] } };
  let styles = false, asked = '';
  const document = { fonts: { ready: Promise.resolve() }, body: { append: b => { asked = b.innerHTML; } }, querySelectorAll: () => drawn.filter(x => /data-fa="/.test(x.outerHTML)),
    createElement: () => ({ style: {}, setAttribute() {}, remove() {}, innerHTML: '', offsetWidth: 1, get firstChild() { return this.innerHTML ? {} : null; } }) };
  const f = new Function('window', 'document', 'word', 'esc', 'getComputedStyle', 'setTimeout', src + '\nreturn { icon, coverIcon, pic, isKit: () => kit };')(w, document, h => W[String(h).toLowerCase()], esc, () => ({ content: styles ? '"x"' : 'none' }), (fn, ms, ...a) => { later.push([fn, ms, a]); });
  return { ...f, asked: () => asked, come() { w.FontAwesomeKitConfig = {}; styles = true; }, async run() { const now = later.splice(0); for (const [fn, , a] of now) fn(...a); await tick(); } };
}
const El = html => { const x = { outerHTML: html, dataset: {} }; Object.defineProperty(x, 'dataset', { get: () => ({ fa: (/data-fa="([^"]*)"/.exec(x.outerHTML) || [])[1], icon: (/data-icon="([^"]*)"/.exec(x.outerHTML) || [])[1] }) }); return x; };

(async () => {
  await test('until the kit has come an icon is the nearest of the small set, or a place that is kept, and says which it stands for', () => {
    const p = page();
    assert.strictEqual(p.icon('lock'), '<svg class="ic" data-fa="far fa-key" viewBox="0 0 512 512" data-icon="@IconLock" aria-hidden="true"><path d="M1"/></svg>', 'what Mench says is drawn');
    assert.strictEqual(p.pic('tasks'), '<svg class="ic" data-fa="far fa-square-check fa-sharp" viewBox="0 0 448 512" aria-hidden="true"><path d="M2"/></svg>');
    assert.strictEqual(p.pic('wild'), '<svg class="ic" data-fa="far fa-deer rotate-90" aria-hidden="true"></svg>'); assert.ok(p.pic('wild', 'box').includes('M3') && p.pic('wild', 'box').includes('data-fa="far fa-deer rotate-90"'));
    assert.ok(p.pic('warm').startsWith('<span class="appender_4230"><svg')); assert.strictEqual(p.coverIcon('', ''), ''); assert.ok(/M3/.test(p.coverIcon('', 'box'))); assert.strictEqual(p.coverIcon('\u{1F984}'), '<span class="cve">\u{1F984}</span>');
  });
  await test('once its styles and fonts are here the kit draws them itself, where they stand, and all that is drawn from then on', async () => {
    const q = page(), els = [El(q.icon('lock')), El(q.pic('wild')), El('<span data-fa="far fa-key">S</span>'), El('<b>no icon</b>')], p = page(els);
    await p.run(); assert.ok(!p.isKit() && /^<svg/.test(els[0].outerHTML), 'the kit is not there yet');
    p.come(); await p.run(); assert.ok(p.asked().includes('fa-deer') && !p.isKit(), 'the fonts of what is drawn are asked for first');
    await p.run(); assert.deepStrictEqual(els.map(x => x.outerHTML), ['<i class="far fa-key" data-icon="@IconLock" aria-hidden="true"></i>', '<i class="far fa-deer rotate-90" style="rotate:90deg" aria-hidden="true"></i>', '<i class="far fa-key" aria-hidden="true"></i>', '<b>no icon</b>']);
    assert.ok(p.isKit() && p.icon('lock') === els[0].outerHTML && p.pic('wild') === els[1].outerHTML);
  });
  if (!process.exitCode) console.log(passed + ' tests of the icons passed.');
})();
