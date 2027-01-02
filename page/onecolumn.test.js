// https://mench.com/@3904955 Mench Tests
// One column (web/styles.css, "What a page does with its width" in docs/site.md): a wide window widens a page up to a point, and never splits it. How it looks was tried in a browser, from 360 to 2560 pixels.
// Run: node page/onecolumn.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), css = require('../pageparts').styles().replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ of: m[1].trim(), says: m[2] }));
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e.message); process.exitCode = 1; } };

test('a page is one column beside the menu, as wide as Mench says and no wider, and none has a width of its own', () => {
  assert.deepStrictEqual(rules.filter(r => /(^|[\s,])\.shell$/.test(r.of) && /grid-template-columns/.test(r.says)).map(r => /grid-template-columns: ([^;]*);/.exec(r.says)[1]), ['var(--rail) minmax(0, var(--across))']);
  for (const r of rules) if (/(^|\s)(#main|\.main)$/.test(r.of)) assert.ok(!/max-width|(^|[\s;])width: \d/.test(r.says), r.of + ' { ' + r.says + ' }');
  assert.deepStrictEqual(['--page', '--wider'].map(name => (css.match(new RegExp('(^|[\\s;{])' + name + ': \\d+px;', 'g')) || []).length), [1, 1], 'the server finds no place for the two widths (apps/3898679.sizes.js)');
});
// how wide the page of an app is, is Mench's to say (@AppsAsWideAsTheWindow, @AppsWithAWiderPage and @AppsThatAreASheet): here as it said so
const said = require('../apps/6287')({ ai: {} }).tabsNow();
// (home has no name of its own, and the page of Custom Fields is said on Mench: apps/7938657.js)
test('every page that has more room is a page there is, and is of one kind', () => {
  const views = new Set([...read('page/start.js').matchAll(/const (?:APP_VIEWS|PART_VIEWS) = \{([^}]*)\}/g)].flatMap(m => [...m[1].matchAll(/\w+: '(\w+)'/g)].map(x => x[1].toLowerCase())).concat('home', 'customfields')), wider = [...said.wide, ...said.full, ...said.sheets];
  assert.deepStrictEqual(wider.filter(v => !views.has(v)), []); assert.strictEqual(new Set(wider).size, wider.length);
});
test('two tabs stand on the line of the name, and those of an app Mench lists for it, and what begins something new right beside the name', () => {
  const src = read('page/renderers.js'), from = src.indexOf('  const appHead = '), code = src.slice(from, src.indexOf('};', src.indexOf("return '<div class=\"head'", from)) + 2);
  const head = (n, sheet, beside) => new Function('APP_VIEWS', 'overOf', 'tabRow', 'SHEETS', 'BESIDE', 'tabsOf', 'pic', 'esc', 'W', 'H', code + ' return appHead("Tasks", "<i>more</i>", "<b>new</b>");')({ tasks: 'Tasks' }, () => '', () => n ? '<nav>tabs</nav>' : '', new Set(sheet ? ['tasks'] : []), new Set(beside ? ['tasks'] : []), () => Array(n), () => '', String, String, h => h.toLowerCase());
  assert.strictEqual(head(2), '<div class="head few"><h1><a class="apn" href="/@tasks" data-appdoes="tasks">Tasks</a><b>new</b></h1><nav>tabs</nav></div><div class="tabbar2"><i>more</i></div>'); assert.match(head(3), /^<div class="head"><h1>.*<\/h1><\/div><nav>tabs<\/nav>/); assert.match(head(2, true), /^<div class="head one">/); assert.strictEqual(head(0), '<div class="head"><h1><a class="apn" href="/@tasks" data-appdoes="tasks">Tasks</a><i>more</i><b>new</b></h1></div>');
  assert.strictEqual(head(3, false, true), head(2)); assert.match(head(3, true, true), /^<div class="head one">/, 'over a sheet they stand as over any sheet'); assert.deepStrictEqual(said.beside, ['messages', 'tasks']);
  for (const v of ['tasks', 'calendar']) assert.ok(said.full.includes(v), v + ' has columns, so it has all the width there is');
});
test('tabs that do not fit beside the name have a line of their own; three of them on a phone stand closer, and the first alone says its number', () => {
  const of = sel => rules.filter(r => r.of.split(/,(?![^(]*\))/).some(s => s.trim() === sel)).map(r => r.says).join(';'), three = '.head.few:has(.apptabs > a:nth-of-type(3):last-of-type)';
  assert.match(of('.head.few'), /flex-wrap: wrap/); assert.match(of('.head.few .apptabs'), /flex: 0 1 auto; max-width: 100%/, 'a row wider than the page moves sideways in itself, and not the page'); assert.match(of(three), /flex-wrap: nowrap/); assert.match(of(three + ' .apptabs a:not(:first-of-type) i'), /display: none/);
});
test('one thing to a line: only small squares and the short fields of a form stand as many to a line as fit', () => {
  // the answers of several models are compared, each in a column of its own. Genie Home is a page of its own making (apps/7970506.page.js)
  const may = r => r.of === '.macols' || /^\.gh/.test(r.of), wide = rules.map(r => ({ of: r.of, least: Number((/repeat\(auto-fi(?:ll|t), minmax\((?:min\(100%, )?(\d+)px/.exec(r.says) || [])[1]) })).filter(r => r.least > 300 && !may(r));
  assert.deepStrictEqual(wide, [], 'a thing this wide is a line, not a square: a wide window puts two of them beside each other');
});
test('an icon under an intent and its number touch, and neither is ever covered by the other', () => {
  const halves = rules.filter(r => /\.(actb|pk|actg)\b/.test(r.of) && !/\.glance|\.gls/.test(r.of)); assert.ok(halves.length > 9);
  for (const r of halves) { assert.ok(!/margin[a-z-]*: [^;]*-\d/.test(r.says), r.of + ' is drawn over what stands beside it'); const back = /background(?:-color)?: ([^;]*)/.exec(r.says); if (back) assert.match(back[1].trim(), /^none$|^color-mix\(in srgb, [^)]*(\([^)]*\))?[^)]* \d+%, transparent\)$/, r.of + ' takes a tint that hides what is under it'); }
});
console.log(passed + ' tests passed');
