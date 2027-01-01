// The photos added to a form (apps/12524.page.js): what is taken out, or belongs to a form that was closed, is not sent. Run: node apps/12524.page.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
// a page with that part alone: each photo waits to be made smaller until `go` is called
function form() {
  const on = {}, sent = [], let$ = [], asked = []; const at = { SITE: { uploads: { photo: 100, video: 100 } }, document: { addEventListener: (what, f) => { on[what] = f; }, querySelector: () => null, querySelectorAll: () => [] }, CSS: { escape: x => x }, URL: { createObjectURL: f => f.name, revokeObjectURL() {} },
    Tx: (h, text) => text, Hx: (h, text) => text, esc: String, icon: () => '', n: String, sizeOf: String, setTimeout, CustomEvent: class {}, sure: async question => { asked.push(question); return at.yes !== false; }, smaller: f => new Promise(done => let$.push(() => done({ size: 1, name: f.name }))), sendFile: async f => { sent.push(f.name); return { ok: true, handle: 'H' + f.name }; } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '12524.page.js'), 'utf8') + '\nthis.api = { phOf, phAdd, photosIn, photosGone };', at); at.api.phOf('x').how = { most: 5 };
  return { ...at.api, sent, asked, at, add: (...names) => at.api.phAdd('x', names.map(name => ({ name, type: 'image/jpeg' }))), go: async () => { const f = let$.shift(); if (f) f(); await new Promise(r => setTimeout(r, 5)); },
    out: i => on.click({ preventDefault() {}, target: { closest: () => ({ dataset: { phout: String(i) }, closest: () => ({ dataset: { photos: 'x' } }) }) } }) };
}
(async () => {
  await test('a photo is made smaller and sent, one after another', async () => { const f = form(), all = f.add('a', 'b'); await f.go(); await f.go(); await all; assert.deepStrictEqual([f.sent, [...f.photosIn('x')]], [['a', 'b'], ['Ha', 'Hb']]); });
  await test('one taken out while it is made smaller is not sent, and the next one is', async () => { const f = form(), all = f.add('a', 'b'); await f.out(0); await f.go(); await f.go(); await all; assert.deepStrictEqual([f.sent, [...f.photosIn('x')]], [['b'], ['Hb']]); });
  await test('what is taken out is asked about by its name first, and stays where the answer is no', async () => { const f = form(), all = f.add('a', 'b'); await f.go(); await f.go(); await all; f.at.yes = false; await f.out(0); assert.deepStrictEqual([f.asked.length, [...f.photosIn('x')]], [1, ['Ha', 'Hb']]); f.at.yes = true; await f.out(0); assert.deepStrictEqual([...f.photosIn('x')], ['Hb']); });
  await test('a form that is closed sends nothing more, even where another begins under its name', async () => { const f = form(), all = f.add('a', 'b'); f.photosGone('x'); f.phOf('x'); await f.go(); await f.go(); await all; assert.deepStrictEqual([f.sent, [...f.photosIn('x')]], [[], []]); });
  console.log('photos of a form: ' + passed + ' tests passed');
})();
