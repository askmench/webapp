// The colors of the site (apps/7888518.js): every one is Mench's, and the sheet and the page write none. Run: node apps/7888518.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), colors = require('./7888518'), fonts = require('./42582.fonts');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, ''), SHEET = bare(fs.readFileSync(path.join(__dirname, '..', 'web/styles.css'), 'utf8')), names = new Set(colors.all().map(c => c.name));
(async () => {
  await test('the sheet names its colors and writes none but white and black', () => {
    assert.ok(names.size >= 16 && fs.readFileSync(path.join(__dirname, '..', 'web/styles.css'), 'utf8').includes('/*{{colors}}*/'));
    const rules = [...SHEET.matchAll(/\{([^{}]*)\}/g)].map(m => m[1]).join(';'), typed = [...rules.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m => m[0].toLowerCase()).filter(h => !['#fff', '#000'].includes(h));
    assert.deepStrictEqual([...new Set(typed)], [], 'name it: an entity under @Colors, and var(--its name) here');
    assert.deepStrictEqual([...new Set([...rules.matchAll(/rgba?\(([^)]*)\)/g)].map(m => m[1].split(',').slice(0, 3).join().replace(/\s/g, '')).filter(v => !['0,0,0', '255,255,255'].includes(v)))], [], 'a part of a color is color-mix(in srgb, var(--its name) 20%, transparent)');
  });
  await test('every name the sheet draws with is a color, or a measure the sheet or the page sets', () => {
    const PAGE = require('../pageparts').code(), sets = new Set([...SHEET.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1].slice(2))), page = h => PAGE.includes('--' + h);
    assert.deepStrictEqual([...new Set([...SHEET.matchAll(/var\(--([a-z0-9-]+)(\s*[,)])/g)].filter(m => m[2].trim() === ')').map(m => m[1]))].filter(h => !names.has(h) && !sets.has(h) && !page(h)), []);
  });
  await test('the page and the emails write none either', () => {
    for (const f of [...fs.readdirSync(path.join(__dirname, '..', 'page')).map(f => 'page/' + f), ...fs.readdirSync(path.join(__dirname, '..', 'apps')).filter(f => /\.page(\.[a-z0-9]+)?\.js$/.test(f)).map(f => 'apps/' + f), 'apps/7817864.js', 'apps/7817864.reach.js', 'apps/7763693.sharecard.js', 'apps/7694844.outside.js']) { if (!/\.js$/.test(f)) continue;
      const s = bare(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')); assert.deepStrictEqual([...s.matchAll(/(?:color|background|fill|stroke|border)[a-z-]*["']?\s*[:=]\s*["']?#[0-9a-fA-F]{3,8}\b/g)].map(m => m[0]), [], f + ': a color is of(\'blue\') of apps/7888518.js, or var(--blue)'); }
  });
  await test('every color the server asks for by its name is one', () => {
    const files = ['', 'apps'].flatMap(d => fs.readdirSync(path.join(__dirname, '..', d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(__dirname, '..', d, f)));
    assert.deepStrictEqual([...new Set(files.flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/\bcolors\.of\('([a-z0-9]+)'/g)].map(m => m[1])))].filter(n => !names.has(n)), []);
  });
  await test('what was taken off the list, or says no color, goes on as the last Mench had for it', async () => {
    const born = require('../born'), keep = born.idsOf; born.idsOf = async () => ({ colors: 3 });
    try { const read = await colors.ask(async (sql, [list]) => { assert.ok(list === 3 && /ORDER BY c\.id/.test(sql)); return [{ id: 9, born: 'colorblue', value: '#112233' }, { id: 9, born: 'colorblue', value: 'purple' }, { id: 8, born: 'colored', value: '#fff, #000' }, { id: 5, born: 'other', value: '#fff' }]; });
      assert.deepStrictEqual(read.find(c => c.name === 'blue'), { id: 9, name: 'blue', pair: ['#112233'] }); assert.ok(!read.some(c => c.name === 'other') && read.length === names.size + 1, 'and those it holds none of are as they were'); } finally { born.idsOf = keep; }
  });
  await test('a color is one or two, light and dark, and anything else is none', () => {
    assert.deepStrictEqual(['#1f6bff, #5B93FF', '#fff', ' #FFC21A ', 'red', '#12', '#fff, blue', '#fff,#000,#111', '', null].map(colors.pairOf), [['#1f6bff', '#5b93ff'], ['#fff'], ['#ffc21a'], null, null, null, null, null, null]);
    assert.deepStrictEqual(['ColorBlue', 'colorink', 'Colors ', 'TheColorBlue'].map(colors.nameOf), ['blue', 'ink', '', '']);
  });
  await test('the sheet is sent with them, light and dark, and dark by itself for what lies over a photo; what holds on both is said once', () => {
    const css = colors.rules([{ name: 'bg', pair: ['#fff', '#000'] }, { name: 'red', pair: ['#e5383b'] }]);
    assert.strictEqual(css, ':root{--bg:#fff;--red:#e5383b;}:root[data-theme="dark"],.ondark{--bg:#000;}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#000;}}');
    assert.ok(colors.dress('a/*{{colors}}*/b').includes('--ink:#000000;') && !colors.dress('a/*{{colors}}*/b').includes('{{')); assert.strictEqual(colors.of('blue', true), '#5b93ff'); assert.strictEqual(colors.of('red', true), '#e5383b'); assert.deepStrictEqual([colors.of('mauve'), colors.pairOf('Canvas')], ['CanvasText', null]);
  });
  await test('a site wears its own over them, in the light and in the dark', async () => {
    const all = colors.all(), blue = all.find(c => c.name === 'blue'); blue.id = 7;
    const css = await colors.own(async (sql, [site, ids]) => { assert.ok(site === 5 && ids.includes(7)); return [{ id: 7, value: '#aa0000' }]; }, 5); blue.id = -1;
    assert.ok(css.startsWith(':root{--blue:#aa0000;}') && css.includes(':root[data-theme="dark"],.ondark{--blue:#aa0000;}')); assert.ok(fonts.head(fonts.resolve({ colors: css }, null)).includes('--blue:#aa0000'), 'it is in the page from its first moment');
    assert.strictEqual(fonts.head(fonts.resolve(null, null)), '');
  });
  console.log(process.exitCode ? 'colors: some tests failed' : 'colors: ' + passed + ' tests passed');
})();
