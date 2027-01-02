// The one window that the editor, a question and most of what opens over a page share (page/managing.js). Run: node page/managing.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), test = require('node:test'), src = fs.readFileSync(path.join(__dirname, 'managing.js'), 'utf8');
const from = src.indexOf('  function dialog('), to = src.indexOf('  const fl = ', from); assert.ok(from > 0 && to > from);

// a page with one window, which says that it closed only when it is told to
function page() {
  const heard = {}, d = { open: false, innerHTML: '', dataset: {}, addEventListener: (k, f) => { (heard[k] = heard[k] || []).push(f); }, querySelector: () => null, showModal() { d.open = true; }, close() { d.open = false; } };
  let there = null; const dialog = new Function('$', 'document', 'DLG_APPS', 'esc', 'appLoaded', src.slice(from, to) + 'return dialog;')(() => there, { createElement: () => d, body: { appendChild: x => { there = x; } } }, { entity: 'EntityEditor' }, String, () => {});
  return { d, dialog, closed: () => heard.close.forEach(f => f()) };
}
test('a window opened right after another one closed keeps what is in it, though that the first closed is only said then', () => {
  const p = page(); p.dialog('First', '', '<p>one</p>'); p.d.close(); p.dialog('Second', '', '<p>two</p>', { save: 'entity' }); p.closed();
  assert.match(p.d.innerHTML, /two/); assert.strictEqual(p.d.dataset.app, 'EntityEditor');
  p.d.close(); p.closed(); assert.deepStrictEqual([p.d.innerHTML, p.d.dataset.app], ['', undefined], 'closed for good, it holds nothing');
});
