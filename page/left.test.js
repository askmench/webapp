// What an answer leaves to its reader, on the page (page/left.js).      Run: node page/left.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, 'left.js'), 'utf8');
// the part, on a page that holds what `drawn` says of each: what it draws, and what it tells the server
function page() {
  const heard = { click: [], submit: [] }, told = [], drawn = new Map(), document = { addEventListener: (k, f) => heard[k].push(f), querySelectorAll: s => { const tag = /"(.+)"/.exec(s)[1]; return drawn.has(tag) ? [{ set outerHTML(v) { drawn.set(tag, v); } }] : []; } }, opened = [];
  const it = new Function('document', 'esc', 'icon', 'Hx', 'longest', 'atOnce', 'late', 'word', 'CSS', 'setTimeout', code + '\nreturn { leaveBar, leaveSay };')(document, String, n => '<' + n + '>', (h, t) => t.replace(/[{}]/g, ''), () => 9, c => { told.push(c); c.show(true); return c; }, (...a) => opened.push(a), () => ({ cover: '+#' }), { escape: String }, () => 0);
  const bar = (tag, left) => { const html = it.leaveBar({ hashtag: tag, left }); drawn.set(tag, html); return html; };
  const box = (tag, form = false) => ({ dataset: { left: tag }, matches: s => s === 'form' && form }), press = (tag, does, form) => { const b = { dataset: { leftdo: does }, closest: () => box(tag, form) }; heard.click[0]({ target: { closest: s => (s === '[data-leftdo]' ? b : null) }, preventDefault() {}, stopPropagation() {} }); };
  return { it, bar, press, told, drawn, opened, heard };
}
test('a step has two presses, a question a box, and what became of either stands in their place', () => {
  const p = page(); assert.strictEqual(p.it.leaveBar({ hashtag: 'A' }), ''); assert.ok(/data-leftdo="task">Make it a task<.*Not needed/.test(p.bar('A', { kind: 'step' }))); assert.ok(/^<form .*name="says".*Answer it.*Not needed/.test(p.bar('Q', { kind: 'question' })));
  assert.ok(/data-lefttask="T1">It is a task now</.test(p.bar('B', { kind: 'step', task: 'T1' }))); assert.ok(/href="\/Mine">You answered it</.test(p.bar('C', { kind: 'question', said: 'Mine' }))); assert.ok(/Not needed <button.*data-leftdo="back"/.test(p.bar('D', { kind: 'step', no: true })));
});
test('a press shows at once, is told behind it, and stands as before where it is refused', () => {
  const p = page(); p.bar('A', { kind: 'step' }); p.press('A', 'task'); const [c] = p.told; assert.deepStrictEqual([c.to, c.body, /It is a task now/.test(p.drawn.get('A')), /href/.test(p.drawn.get('A'))], ['/api/tasks/message', { message: 'A' }, true, false]);
  c.yes({ hashtag: 'T7' }); assert.ok(/data-lefttask="T7"/.test(p.drawn.get('A')), 'once it is written it leads to the task'); c.show(false); assert.ok(/Make it a task/.test(p.drawn.get('A')));
  p.press('A', 'no'); assert.deepStrictEqual(p.told[1].body, { intents: ['A'], do: 'no' }); assert.ok(/Bring back/.test(p.drawn.get('A'))); p.press('A', 'back'); assert.deepStrictEqual([p.told[2].body, /Make it a task/.test(p.drawn.get('A'))], [{ intents: ['A'], do: 'back' }, true]);
});
test('a question is answered by a reply to it, in the words of whoever wrote it', () => {
  const p = page(); p.bar('Q', { kind: 'question' }); const f = { dataset: { left: 'Q' }, says: { value: ' The loft ', focus() {} } }, send = () => p.heard.submit[0]({ target: { closest: () => f }, preventDefault() {} }); send(); assert.deepStrictEqual([p.told[0].to, p.told[0].body], ['/api/intents', { text: 'The loft\n+#Q' }]); assert.ok(/You answered it/.test(p.drawn.get('Q')));
  f.says.value = ' '; send(); assert.strictEqual(p.told.length, 1, 'nothing is sent where nothing is said');
});
