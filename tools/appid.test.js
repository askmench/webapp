// tools/appid.js: an app's files follow the id it has after a merge. Run: node tools/appid.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const A = require('./appid');
let passed = 0;
const t = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };

t('a whole number is changed, never a part of a longer one', () => {
  const req = n => 'req' + "uire('./apps/" + n + "')";      // (written in two, so the layout test does not read it as this file's own)
  const s = A.swap(req('1234567') + ' // app 1234567, not 11234567 nor 12345678 (#1234567)', '1234567', '765');
  assert.strictEqual(s.count, 3);
  assert.strictEqual(s.text, req('765') + ' // app 765, not 11234567 nor 12345678 (#765)');
});
t('the index of apps keeps its rows in the order of their numbers', () => {
  const md = 'Intro\n\n| Id | App |\n|---|---|\n| 100 | A |\n| 9000 | B |\n| 300 | C |\n\nAfter';
  assert.strictEqual(A.sortIndex(md), 'Intro\n\n| Id | App |\n|---|---|\n| 100 | A |\n| 300 | C |\n| 9000 | B |\n\nAfter');
});
t('in a copy of the repository: the files are renamed, every place that names the number follows, the copy still loads', () => {
  const root = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'appid-'));
  try {
    // the tool and a small repository of its own
    fs.mkdirSync(path.join(tmp, 'tools')); fs.mkdirSync(path.join(tmp, 'apps')); fs.mkdirSync(path.join(tmp, 'page'));
    fs.copyFileSync(path.join(root, 'tools', 'appid.js'), path.join(tmp, 'tools', 'appid.js'));
    fs.writeFileSync(path.join(tmp, 'apps', '1234567.js'), "module.exports = () => 'skills';\n");
    fs.writeFileSync(path.join(tmp, 'apps', '1234567.page.js'), '  // apps/1234567.page.js\n');
    fs.writeFileSync(path.join(tmp, 'apps', '2.js'), 'const s = req' + "uire('./1234567');\nmodule.exports = s;\n");
    fs.writeFileSync(path.join(tmp, 'apps', 'README.md'), '| Id | App |\n|---|---|\n| 2 | Two |\n| 1234567 | Skills |\n| 9999 | Nine |\n');
    fs.writeFileSync(path.join(tmp, 'page', 'order.json'), JSON.stringify(['page/a.js', 'apps/1234567.page.js']));
    const tool = require(path.join(tmp, 'tools', 'appid.js'));
    assert.throws(() => tool.run('1234567', '2', false), /already has files under 2/);
    assert.throws(() => tool.run('55', '66', false), /no file of apps\/ carries the id 55/);
    const dry = tool.plan('1234567', '42');
    assert.deepStrictEqual(dry.renames.map(r => r[1]).sort(), ['apps/42.js', 'apps/42.page.js']);
    const log = console.log; console.log = () => {};
    try { tool.run('1234567', '42', false); } finally { console.log = log; }
    const ls = fs.readdirSync(path.join(tmp, 'apps')).sort();
    assert.deepStrictEqual(ls, ['2.js', '42.js', '42.page.js', 'README.md']);
    assert.strictEqual(require(path.join(tmp, 'apps', '2.js'))(), 'skills', 'what required the app by its old number requires it by its new one');
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(tmp, 'page', 'order.json'), 'utf8')), ['page/a.js', 'apps/42.page.js']);
    assert.strictEqual(fs.readFileSync(path.join(tmp, 'apps', 'README.md'), 'utf8'), '| Id | App |\n|---|---|\n| 2 | Two |\n| 42 | Skills |\n| 9999 | Nine |\n');
    assert.ok(fs.readFileSync(path.join(tmp, 'apps', '42.page.js'), 'utf8').includes('apps/42.page.js'));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
console.log('appid: ' + passed + ' tests passed');
