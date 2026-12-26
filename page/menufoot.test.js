// The title of a widget of the left menu (page/menufoot.js): how many it counts and its name, in one. Run: node
// page/menufoot.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'menufoot.js'), 'utf8'), line = src.split('\n').find(l => l.includes('const wdgTitle = '));
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), n = x => Number(x).toLocaleString('en-US');
const title = list => new Function('wdg', 'n', 'esc', line + '\nreturn wdgTitle;')({ list }, n, esc);
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

test('the number stands first, and one is said as one', () => {
  const t = title([{ key: 'aichats', one: 'AI Chat' }, { key: 'recentlycreated', one: 'Recently Created' }]);
  assert.strictEqual(t('aichats', 'AI Chats', 78), '78 AI Chats'); assert.strictEqual(t('aichats', 'AI Chats', 1204), '1,204 AI Chats'); assert.strictEqual(t('aichats', 'AI Chats', 1), '1 AI Chat');
  assert.strictEqual(t('recentlycreated', 'Recently Created', 1), '1 Recently Created');
});
test('a widget with nothing to count, or none yet, is its name alone', () => { const t = title([]); for (const none of [0, undefined, null]) assert.strictEqual(t('aichats', 'AI Chats', none), 'AI Chats'); });
test('before the widgets are read, and in any name', () => { assert.strictEqual(title(null)('aichats', 'AI Chats', 1), '1 AI Chats'); assert.strictEqual(title([])('x', 'A <b> & C', 2), '2 A &lt;b> &amp; C'); });
console.log('menu foot: ' + passed + ' tests passed');
