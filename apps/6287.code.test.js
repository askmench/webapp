// apps/6287.code.js: which files are whose. Run: node apps/6287.code.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), code = require('./6287.code');

// a repository of its own: by the name, by the first lines, beside another, and by nothing
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'whose-')), lay = files => { for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.join(root, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); } };
lay({ 'apps/7.js': '', 'apps/7.page.near.js': '', 'apps/7.fields.test.json': '{}', 'apps/README.md': '| 7 |', 'README.md': '', 'package.json': '{}',
  'read.js': '// @ts-check\n// https://mench.com/@11 Interactions\n', 'read.test.js': "'use strict';\n", 'read.thread.test.js': '', 'page/list.js': '  // https://mench.com/@12 Interface\n  const a = 1;\n', 'db/schema.sql': '-- https://mench.com/@11 Interactions\n', 'db/schema.test.js': '',
  'web/index.html': '<!doctype html>\n<!-- https://mench.com/@13 MENCH -->\n', 'web/styles.css': '/* https://mench.com/@12 Interface */\n', 'docs/read.md': '# How it is read\n\nOf https://mench.com/@11 (Interactions).\n',
  'lost.js': '// What Mench is: https://mench.com/about\n// see https://mench.com/@Handle\n', 'far.js': '\n'.repeat(9) + '// https://mench.com/@11 Interactions\n' });
const of = Object.fromEntries(code.whose(root)); fs.rmSync(root, { recursive: true, force: true });
assert.deepStrictEqual(of, { 'apps/7.fields.test.json': '7', 'apps/7.js': '7', 'apps/7.page.near.js': '7', 'db/schema.sql': '11', 'db/schema.test.js': '11', 'docs/read.md': '11', 'far.js': '', 'lost.js': '', 'page/list.js': '12', 'read.js': '11', 'read.test.js': '11', 'read.thread.test.js': '11',
  'web/index.html': '13', 'web/styles.css': '12' });

// and back, in this one: what runs before its tests, and where it is read
assert.deepStrictEqual(code.of(6287).filter(f => /code/.test(f)), ['apps/6287.code.js', 'apps/6287.code.test.js']); assert.ok(code.of('4341').indexOf('interactions.js') < code.of('4341').indexOf('interactions.test.js')); assert.deepStrictEqual(code.of(1), []);
assert.strictEqual(code.address('born.js'), 'https://github.com/askmench/webapp/blob/main/born.js');
console.log('whose each file is: by its name, by its first lines, and back: 3 tests passed');
