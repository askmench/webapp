// What an answer leaves to its reader, on the page (page/left.js).      Run: node page/left.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, 'left.js'), 'utf8');
// the part, on a page that holds what `drawn` says of each: what it draws, and what it tells the server
function page() {
  const heard = { click: [], submit: [] }, told = [], toasts = [], drawn = new Map(), document = { addEventListener: (k, f) => heard[k].push(f), querySelectorAll: s => { const tag = /"(.+)"/.exec(s)[1]; return drawn.has(tag) ? [{ set outerHTML(v) { drawn.set(tag, v); } }] : []; } }, opened = [];
  const it = new Function('document', 'esc', 'icon', 'Hx', 'longest', 'atOnce', 'late', 'word', 'CSS', 'setTimeout', 'menuChoices', 'menuSay', 'toast', 'Tx', code + '\nreturn { leaveBar, leaveSay, askedList };')(document, String, n => '<' + n + '>', (h, t, ...f) => t.replace(/\{\}/g, () => f.shift()).replace(/[{}]/g, ''), () => 9, c => { told.push(c); c.show(true); return c; }, (...a) => opened.push(a), () => ({ cover: '+#' }), { escape: String }, () => 0, () => [{ key: 'yes', name: 'Yes' }, { key: 'no', name: 'No' }], (m, k) => ({ yes: 'Yes', no: 'No' })[k], m => toasts.push(m), (h, t) => t);
  const bar = (tag, left) => { const html = it.leaveBar({ hashtag: tag, left }); drawn.set(tag, html); return html; };
  const box = (tag, form = false) => ({ dataset: { left: tag }, matches: s => s === 'form' && form }), press = (tag, does, form) => { const b = { dataset: { leftdo: does }, closest: () => box(tag, form) }; heard.click[0]({ target: { closest: s => (s === '[data-leftdo]' ? b : null) }, preventDefault() {}, stopPropagation() {} }); };
  return { it, bar, press, told, drawn, opened, heard, toasts };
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
test('what asks for a yes or a no has both, with room for words, and what was said can be changed with the words at hand', () => {
  const p = page(); assert.ok(/^<form .*data-leftsay="yes">Yes<.*data-leftsay="no">No<.*name="says"/.test(p.bar('Y', { kind: 'yesno' })) && !/Not needed/.test(p.bar('Y', { kind: 'yesno' })));
  const press = (say, words) => { const box = { dataset: { left: 'Y', yn: '' }, says: { value: words } }, b = { dataset: { leftsay: say }, closest: () => box }; p.heard.click[0]({ target: { closest: s => (s === '[data-leftsay]' ? b : null) }, preventDefault() {}, stopPropagation() {} }); return p.told[p.told.length - 1]; };
  assert.deepStrictEqual([press('yes', ' Dark red ').to, p.told[0].body, /You said <b>Yes<\/b>: Dark red<.*data-leftsay="">Change it</.test(p.drawn.get('Y'))], ['/api/yesorno', { intent: 'Y', say: 'yes', words: 'Dark red' }, true]);
  const others = p.it.leaveBar({ hashtag: 'Z', left: { kind: 'yesno', none: true, of: [{ handle: 'ann', name: 'Ann', say: 'no', words: 'Too dark' }, { handle: 'bo', name: 'Bo', say: '' }] } }); assert.ok(/>Ann<\/a> said <b>No<\/b>: Too dark<.*>Bo<\/a> has not said yes or no yet</.test(others) && !/<form|data-left=/.test(others), 'whoever asked reads what each said, and has nothing to press');
  assert.deepStrictEqual([press('', '').body, /^<form .*value="Dark red"/.test(p.drawn.get('Y'))], [{ intent: 'Y', say: '', words: '' }, true]); p.told[1].show(false); assert.ok(/You said <b>Yes/.test(p.drawn.get('Y')), 'refused, it stands as it did');
  p.heard.submit[0]({ target: { closest: () => ({ dataset: { left: 'Y', yn: '' } }) }, preventDefault() {} }); assert.deepStrictEqual([p.toasts, p.told.length], [['Choose yes or no'], 2], 'words alone decide nothing');
  assert.ok(/<li><a href="\/Z">Shall it\?<\/a><p>Yes: it does.<\/p><p class="leftby did" data-left="Z"><ban> <span>You said <b>No<\/b>/.test(p.it.askedList([{ hashtag: 'Z', title: 'Shall it?', text: 'Yes: it does.', left: { kind: 'yesno', say: 'no' } }])));
});
