// How long an app takes to open is told where it was long (page/opens.js). What Mench is, in full: https://mench.com/about
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), test = require('node:test'), src = fs.readFileSync(path.join(__dirname, 'opens.js'), 'utf8');
// a page with a clock of its own: what it told, and what it waits for
function page({ signed = true, hidden = false, may = '1000', began = 0 } = {}) {
  const p = { at: 0, told: [], later: [], waits: false, hides: [], turn: 1 }, document = { hidden, addEventListener: (what, fn) => p.hides.push(fn), querySelector: () => (p.waits ? {} : null) };
  const its = new Function('performance', 'document', 'decides', 'requestAnimationFrame', 'setTimeout', 'unnamed', 'ME', 'at', "'use strict'; let turn = 1;\n" + src + '\nreturn { opening: watchOpening, moved: n => { turn = n; } };')({ now: () => p.at, getEntriesByType: () => [{ activationStart: began }] }, document, () => may, fn => fn(), fn => p.later.push(fn), (to, body) => p.told.push([to, body]), signed ? { id: 1 } : null);
  p.hide = () => p.hides.forEach(fn => fn()); p.tick = ms => { p.at += ms; p.later.splice(0).forEach(fn => fn()); }; return Object.assign(p, its);
}
test('the first page of a visit counts from when its address was opened, any other from the press, and only what was slow is told', () => {
  const p = page(); p.at = 2600; p.opening('tasks', 1)(); assert.deepStrictEqual(p.told, [['/api/slow', { app: 'tasks', ms: 2600, first: true }]]);
  const next = p.opening('messages', 1); p.at += 900; next(); assert.strictEqual(p.told.length, 1, 'in time'); const slow = p.opening('messages', 1); p.at += 1400; slow(); assert.deepStrictEqual(p.told[1], ['/api/slow', { app: 'messages', ms: 1400, first: false }]);
  const ready = page({ began: 5000 }); ready.at = 5300; ready.opening('tasks', 1)(); assert.deepStrictEqual(ready.told, [], 'a page that was made ready before anybody went there counts from then');
});
test('a page stands once nothing turns in its middle any more', () => {
  const p = page(); p.at = 300; p.waits = true; p.opening('messages', 1)(); assert.strictEqual(p.later.length, 1); p.tick(500); p.tick(700); p.waits = false; p.tick(50); assert.deepStrictEqual(p.told, [['/api/slow', { app: 'messages', ms: 1550, first: true }]]);
});
test('nobody waited for a page that was out of sight, left before it stood or open for a minute, and nothing is known of somebody who is not signed in', () => {
  for (const [how, then] of [[{ hidden: true }], [{}, p => p.hide()], [{}, p => p.moved(2)], [{}, p => { p.at = 61000; }], [{ signed: false }], [{ may: '' }]]) { const p = page(how), stands = p.opening('tasks', 1); p.at = 3000; if (then) then(p); stands(); assert.deepStrictEqual(p.told, [], JSON.stringify(how) + then); }
});
