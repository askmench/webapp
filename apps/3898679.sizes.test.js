// The sizes Mench says, put into the stylesheet (apps/3898679.sizes.js). Run: node apps/3898679.sizes.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), numbers = require('../numbers'), sizes = require('./3898679.sizes');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const sheet = fs.readFileSync(path.join(__dirname, '..', 'web', 'styles.css'), 'utf8'), bare = sheet.replace(/\/\*[\s\S]*?\*\//g, ''), own = require('../pageparts').styles().replace(/\/\*[\s\S]*?\*\//g, '');
const said = css => Object.fromEntries(Object.values(sizes.OF).map(([name]) => [name, (new RegExp('(?:^|[\\s;{])' + name + ': ([^;]*);').exec(css) || [])[1]]));
// Mench with other numbers than on the day each was written
const with$ = (now, fn) => { const held = require('../numbers.test.json'), was = numbers.use({ now: new Map(Object.entries({ ...held, ...now }).filter(([, n]) => typeof n === 'number').map(([h, n]) => [h.toLowerCase(), n])), lost: [], missing: [] }); try { return fn(); } finally { numbers.use(was); } };

test('the sheet says each size once, at its head, and as it is on Mench today nothing in it changes', () => {
  for (const [name] of Object.values(sizes.OF)) assert.strictEqual((bare.match(new RegExp('(^|[\\s;{])' + name + ': ', 'g')) || []).length, 1, name + ' is said more than once, or not at all');
  assert.strictEqual(sizes.dress(sheet), sheet, 'the sheet says other sizes than Mench: a browser would be sent a menu of another size');
  for (const [name] of Object.values(sizes.OF)) assert.ok(own.includes('var(' + name + ')'), 'nothing is drawn by ' + name);
});
test('changed on Mench, a size is another one in the sheet, whose version is another one too', () => {
  const mark = sizes.mark(); with$({ WidthOfTheLeftMenu: 260, HeightOfAMenuEntry: 28.44, IconsInTheBarOfAPhone: 5.5 }, () => {
    assert.deepStrictEqual(said(sizes.dress(bare)), { ...said(bare), '--menu': '260px', '--entry': '28.4', '--icons': '5.5' }); assert.notStrictEqual(sizes.mark(), mark); }); assert.strictEqual(sizes.mark(), mark);
});
test('a slip of the hand makes no page on which it could not be put right', () => {
  with$({ WidthOfTheLeftMenu: 2250, WidthOfTheMinimizedMenu: 0, WidthOfAPage: 10, HeightOfAMenuEntry: 1, IconsInTheBarOfAPhone: 65 }, () => assert.deepStrictEqual([...sizes.now()].filter(([k]) => ['--menu', '--slim', '--page', '--entry', '--icons'].includes(k)), [['--page', '600px'], ['--menu', '480px'], ['--slim', '64px'], ['--entry', '18'], ['--icons', '12']]));
});
test('until Mench is read, the sheet is as it is written', () => { const was = numbers.use({ now: new Map(), lost: [], missing: [] }); try { assert.strictEqual(sizes.now().size, 0); assert.strictEqual(sizes.dress(sheet), sheet); } finally { numbers.use(was); } });
test('a minimized menu holds its icons in its middle, whatever its width, and the whole menu over the page keeps them where they stand', () => {
  assert.match(bare, /body\.folded #nav a \{ width: 100%; padding-left: calc\(var\(--slim\) \/ 2 - 16px\); \}/); assert.match(bare, /body\.railover \.rail \{[^}]*padding-inline: calc\(var\(--rail-x, 0px\) \+ var\(--slim\) \/ 2 - 22px\) 14px;/);
  const slim = 76; assert.deepStrictEqual([slim / 2 - 16, slim / 2 + 4.5, slim / 2 - 22, slim / 2 - 32], [22, 42.5, 16, 6], 'at the width it had, all stand where they stood');
});
console.log('sizes: ' + passed + ' tests passed');
