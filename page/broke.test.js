// What breaks on a page is told (page/broke.js). What Mench is, in full: https://mench.com/about
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), test = require('node:test'), src = fs.readFileSync(path.join(__dirname, 'broke.js'), 'utf8');
// a page whose code is at /app.js, with what it told the server
function page({ before = [] } = {}) {
  const on = {}, told = [], window = { MENCH_BROKE: before }, location = { origin: 'https://mench.com' }, navigator = { maxTouchPoints: 0 };
  const { broke } = new Function('window', 'location', 'navigator', 'addEventListener', 'fetch', "'use strict';\n" + src + "\n  let appPage = 'tasks';\n  return { broke };")(window, location, navigator, (what, fn) => { on[what] = fn; }, (to, o) => { told.push({ to, ...o, said: JSON.parse(o.body) }); return Promise.resolve({}); });
  return { on, told, window, broke };
}
const V = '?v=0123456789', made = (is, message, stack) => Object.assign(Object.create({ name: is }), { message, stack });
const chrome = (...at) => "TypeError: x\n" + at.map(([name, file, line]) => '    at ' + (name ? name + ' (' + file + ':' + line + ':7)' : file + ':' + line + ':7')).join('\n'), safari = (...at) => at.map(([name, file, line]) => name + '@' + file + ':' + line + ':7').join('\n');

test('an error is told once: what the browser says, the lines of our code, the app that was open, and no cookie', () => {
  const p = page(), e = made('TypeError', "Cannot read properties of undefined (reading 'name')", chrome(['taskRow', 'https://mench.com/app.3897375.js' + V + '-ab', 12], ['Array.map', '<anonymous>', 1], ['', 'https://mench.com/app.js' + V, 40], ['x', 'https://elsewhere.example/y.js', 1]));
  assert.strictEqual(p.broke(e), true); assert.strictEqual(p.broke(e), true); assert.strictEqual(p.told.length, 1); const [t] = p.told;
  assert.deepStrictEqual([t.to, t.method, t.credentials, t.said], ['/api/broke', 'POST', 'omit', { is: 'TypeError', says: "Cannot read properties of undefined (reading 'name')", at: [['/app.3897375.js' + V + '-ab', 12], ['/app.js' + V, 40]], app: 'tasks', touch: false }]);
  p.broke(made('TypeError', "undefined is not an object (evaluating 'a.b')", safari(['', 'https://mench.com/app.js' + V, 41], ['map', '[native code]', 1]))); assert.deepStrictEqual(p.told[1].said.at, [['/app.js' + V, 41]], 'as Safari and Firefox say where');
});
test('no fault of the code is told: no answer, what the page says itself, and what another script did', () => {
  const p = page(), ours = chrome(['ask', 'https://mench.com/app.js' + V, 3]);
  for (const [is, says, stack] of [['TypeError', 'Failed to fetch', ours], ['TypeError', 'Load failed', ours], ['TypeError', 'NetworkError when attempting to fetch resource.', ours], ['SyntaxError', 'Unexpected token \'<\', "<!doctype" is not valid JSON', ours], ['Error', 'The server did not answer', ours], ['AbortError', 'The user aborted a request.', ours], ['NotAllowedError', 'play() failed', ours],
    ['TypeError', 'x is not a function', chrome(['f', 'chrome-extension://abc/x.js', 3], ['ask', 'https://mench.com/app.js' + V, 3])], ['TypeError', 'x is not a function', '']]) assert.strictEqual(p.broke(made(is, says, stack)), false, says);
  for (const x of [null, undefined, 'text', 7, {}]) assert.strictEqual(p.broke(x), false); assert.deepStrictEqual(p.told, []);
});
test('heard are the errors nobody caught, a promise too, and what came before this code ran; what stands in quotes is left out', () => {
  const early = { message: "Uncaught SyntaxError: Unexpected token '?'", filename: 'https://mench.com/app.js' + V, lineno: 9, error: null }, p = page({ before: [early] });
  assert.deepStrictEqual([p.window.MENCH_BROKE, p.told.map(t => [t.said.is, t.said.at])], [null, [['SyntaxError', [['/app.js' + V, 9]]]]], 'and from then on the page itself keeps none');
  p.on.error({ message: 'x', error: made('TypeError', 'can\'t access property "name", "Ana Smith, 604" is undefined', safari(['f', 'https://mench.com/app.js' + V, 10])) }); p.on.unhandledrejection({ reason: made('ReferenceError', 'y is not defined', safari(['g', 'https://mench.com/app.js' + V, 11])) }); p.on.error({ target: 'a picture that did not come' });
  assert.deepStrictEqual(p.told.slice(1).map(t => [t.said.says, t.said.at[0][1]]), [['can\'t access property "name", "" is undefined', 10], ['y is not defined', 11]]);
});
test('the page keeps what breaks before its code runs, and tells it where that code never does', async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'web', 'index.html'), 'utf8'), own = (/<script>(\/\* what breaks before[^]*?)<\/script>/.exec(html) || [])[1], told = [], later = [], on = {}, window = { fetch: true };
  assert.ok(own && html.indexOf(own) < html.indexOf('<link rel="stylesheet"') && !/=>|`|\blet\b|\bconst\b/.test(own.replace(/\/\*[^]*?\*\//g, '')), 'first of all, in words the oldest browser reads');
  new Function('window', 'location', 'addEventListener', 'setTimeout', 'fetch', own)(window, { origin: 'https://mench.com' }, (what, fn) => { on[what] = fn; }, fn => later.push(fn), (to, o) => { told.push([to, o.credentials, JSON.parse(o.body)]); return Promise.resolve(); });
  on.error({ message: "SyntaxError: Unexpected token '?'", filename: 'https://mench.com/app.js' + V, lineno: 9 }); later[0](); assert.deepStrictEqual(told, [['/api/broke', 'omit', { is: 'SyntaxError', says: "SyntaxError: Unexpected token '?'", at: [['/app.js' + V, 9]] }]]);
  window.MENCH_BROKE = null; on.error({ message: 'x' }); later[0](); assert.strictEqual(told.length, 1, 'where the code runs, it tells them itself');
});
