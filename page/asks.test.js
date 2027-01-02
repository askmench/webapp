// https://mench.com/@6016312 Forms
// What a window asks: the questions of its form on Mench, in their words and their order, and that what has to be answered is (page/asks.js). Run: node page/asks.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, 'asks.js'), 'utf8'), { CODED } = require('../apps/6016312.trees'), pageparts = require('../pageparts');
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n  ' + (e.stack || e)); process.exitCode = 1; } };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), said = [], on = {}, fields = {};
const page = asks => new Function('LEGEND', 'sapText', 'fl', '$', 'Tx', 'sayIn', 'document', src + '\nreturn { asForm, flq, formLeft, typedIn };')({ asks }, t => esc(t || '').replace(/\n/g, '<br>'), (id, label, input, hint, need) => '[' + (need ? '!' : '') + esc(label) + '|' + input + '|' + (hint || '') + ']', id => fields[id], (h, t, ...v) => t.replace('{}', v[0]), (f, text) => said.push(text), { addEventListener: (k, f) => { on[k] = f; } });

test('each question stands in the words and the order of the form, with what is said under it, and only what is asked', () => {
  const p = page({ Calendar: [['calendar', 'Which one?', '', 1], ['title', 'What is it called?', 'In <b> a\nfew words', 1], ['end', 'When does it end?'], ['place', 'Where?']] }), line = id => q => p.flq(q, id, id);
  assert.strictEqual(p.asForm('Calendar', { words: line('w'), place: line('p'), title: line('t'), 'start end': (a, b) => '(' + (a ? a.t : 'no start') + ', ' + b.t + ')', calendar: () => '' }), '[!What is it called?|t|In &#60;b&#62; a<br>few words](no start, When does it end?)[Where?|p|]', 'what it does not ask is left out, and parts that are drawn together stand where the first of them is asked');
  assert.strictEqual(p.flq({ t: 'How much?', says: 'In dollars.' }, 'a', 'a', 'Up to 9.'), '[How much?|a|In dollars. Up to 9.]');
});
test('what hangs on another answer is asked once that one is chosen, and the first question for a part is the one', () => {
  const p = page({ Reservations: [['kind', 'What kind?', '', 1], ['in', 'When do they arrive?', '', 1, { kind: 'guest' }], ['fare', 'Fare', '', 0, { kind: 'guest' }, ['What does it cost?', 'Empty: priced by itself']], ['owner', 'Which owner?', '', 1, { kind: 'owner' }], ['in', 'From which day?', '', 1, { kind: 'owner' }], ['amount', 'Charge', '', 0, { kind: 'owner', price: 'set' }], ['in', 'never', '', 0, { kind: 'owner' }]] });
  const asks = at => p.asForm('Reservations', Object.fromEntries(['in', 'fare', 'owner', 'amount'].map(k => [k, q => k + ':' + q.t + (q.over ? ' under ' + q.over.t + ', ' + q.over.says : '') + q.must + '; '])), at);
  assert.deepStrictEqual([asks(), asks({ kind: 'guest' }), asks({ kind: 'owner' }), asks({ kind: 'owner', price: 'set' })], ['', 'in:When do they arrive? data-need; fare:Fare under What does it cost?, Empty: priced by itself; ', 'owner:Which owner? data-need; in:From which day? data-need; ', 'owner:Which owner? data-need; in:From which day? data-need; amount:Charge; ']);
});
test('where nothing is told of a form, its window asks for each part by its own name, so that it can be filled in all the same', () => {
  assert.strictEqual(page(undefined).asForm('Calendar', { title: q => q.t + ';', 'start end': (a, b) => a.t + '-' + b.t }), 'title;start-end');
});
test('a window is not sent while something that has to be answered is not, and says which', () => {
  const input = (value, type = 'text', checked = false) => ({ value, type, checked, focus() { this.on = true; } }), box = (label, its, need = '', hidden = false) => ({ dataset: { need }, closest: () => (hidden ? {} : null), querySelectorAll: s => (s === 'input, select, textarea' || !its.some(i => i.pick) ? its : its.filter(i => i.pick)), querySelector: () => ({ textContent: label }) });
  const p = page({}), sends = boxes => { said.length = 0; let stopped = 0; on.submit({ target: { querySelector() {}, querySelectorAll: () => boxes }, preventDefault() { stopped++; }, stopImmediatePropagation() { stopped++; } }); return [stopped, ...said]; }, empty = input(' ');
  assert.deepStrictEqual(sends([box('What is it called?', [input('Lunch')]), box('When?', [empty])]), [2, 'Answer this first: When?']); assert.ok(empty.on, 'its field is ready to be written in');
  assert.deepStrictEqual([sends([box('Which?', [input('a', 'radio'), input('b', 'radio', true)]), box('Not shown', [input('')], '', true), box('Nothing to fill in', [])]), sends([])], [[0], [0]]);
  assert.deepStrictEqual(sends([box('Which listings?', [input('a search'), { ...input('x', 'checkbox'), pick: true }], '[data-c] input')]), [2, 'Answer this first: Which listings?'], 'what is typed to find one is no answer');
  fields.there = { value: 'x' }; assert.deepStrictEqual([p.typedIn('there'), p.typedIn('not')], ['x', undefined], 'what was not asked is not sent');
});
test('the words of a form come with the code of the app whose window it is, and no window asks for a form there is none of', () => {
  const { asks } = pageparts.names(), all = Object.fromEntries([...Object.keys(CODED), 'NoWindow'].map(k => [k, [['a', k]]])), { every, own } = pageparts.told({ words: {}, tree: {}, asks: all });
  assert.deepStrictEqual([...asks.keys()].filter(k => !CODED[k]), [], 'say of it in apps/<id>.forms.js'); assert.ok(asks.size > 15);
  for (const [k, app] of asks) { assert.ok(app, k + ' is asked for by the parts of several apps'); assert.deepStrictEqual(own.get(app).asks[k], [['a', k]]); assert.ok(fs.existsSync(path.join(__dirname, '..', 'apps', app + '.forms.js')), k + ' is a form of another app than the one whose window asks it: ' + app); }
  assert.strictEqual(every.asks, undefined, 'and with no page that has none of them');
});
console.log('what a window asks: ' + passed + ' tests passed');
