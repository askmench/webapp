// Tests for how a time is worded where the pointer rests on it (web/app.js, agoWords): "Synced 38 minutes ago".
// The function is cut out of the page's code and run with stand-ins for the two helpers it uses. Run: node page/ago.test.js
'use strict';
const assert = require('assert');
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'web', 'app.js'), 'utf8'), i = src.indexOf('  const agoWords = t => {'), j = src.indexOf('  function cnxWhen(how, t) {', i);
assert(i > 0 && j > i, 'agoWords is in app.js, before cnxWhen');
const Tx = (id, text, ...a) => { let k = 0; return text.replace(/\{\}/g, () => a[k++] ?? ''); }, n = v => Number(v).toLocaleString('en-US');
const agoWords = new Function('Tx', 'n', src.slice(i, j) + '; return agoWords;')(Tx, n), at = secs => agoWords(Date.now() - secs * 1000);
const want = [[5, 'just now'], [59, 'just now'], [60, '1 minute ago'], [120, '2 minutes ago'], [38 * 60, '38 minutes ago'], [3599, '59 minutes ago'], [3600, '1 hour ago'], [23 * 3600, '23 hours ago'],
  [86400, '1 day ago'], [4 * 86400, '4 days ago'], [364 * 86400, '364 days ago'], [366 * 86400, '1 year ago'], [800 * 86400, '2 years ago']];
for (const [secs, words] of want) assert.strictEqual(at(secs), words, secs + ' seconds');
assert(!/\s\s/.test(want.map(w => at(w[0])).join('|')), 'no number is left out of the words');
// the time shown is the short one, and the whole of it is its title
assert(/const said = \(how === 'synced' \? Tx\('[^']*', "Synced \{\}", agoWords\(t\)\)/.test(src) && /esc\(ago\(t\) \|\| '–'\)/.test(src), 'cnxWhen shows the short time and says the whole of it in its title');
console.log('ago: ' + (want.length + 2) + ' checks passed');
