// https://mench.com/@3904955 Mench Tests
// The layout of the repository holds: every file belongs to one entity on Mench, and says which by its number (apps/6287.code.js). Run: node layout.test.js
//
//   apps/     a file that is one entity's own, an app's, a list's, a command's: its name begins with the number (apps/README.md)
//   page/     the parts of the page every app shares; page/order.json lists every part, these and each app's own
//   the root  what the whole site stands on, each under a name of its own, named in docs/files.md
//   There, and in every other folder, the number stands in the first lines: // https://mench.com/@4341 Interactions
//
// What is checked here is what would otherwise go wrong quietly: a file nobody can place, a part of the page that is
// never joined, a require() that names a file that moved, a test that is never run.
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ROOT = __dirname, read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), has = f => fs.existsSync(path.join(ROOT, f));
const ls = dir => has(dir) ? fs.readdirSync(path.join(ROOT, dir)).sort() : [];

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// A file of apps/: <id>.md, <id>.js, <id>.<part>.js, <id>.page.js, <id>.page.<part>.js, <id>.browser.js, the tests of each, what a test reads in place of Mench (<id>.<part>.test.json), and what the tray lays of an app where that is long (<id>.tray.json).
const APP_FILE = /^(\d+)((\.page)?(\.[a-z0-9]+)?(\.test)?\.js|(\.[a-z0-9]+)?\.test\.json|\.tray\.json|\.css|\.md|\.render\.yaml)$/;
const isTest = f => /\.test\.js$/.test(f), isPagePart = f => /^\d+\.page(\.[a-z0-9]+)?\.js$/.test(f) && !isTest(f);
const apps = ls('apps').filter(f => f !== 'README.md');

test('every file of apps/ is named by the id of its app', () => {
  const odd = apps.filter(f => !APP_FILE.test(f));
  assert.deepStrictEqual(odd, [], 'a file of apps/ begins with the id of its app\'s entity, then says which part of the app it is (apps/README.md): ' + odd.join(', '));
});

test('every file of the code belongs to an entity on Mench, and says which by its number', () => {
  const none = [...require('./apps/6287.code').whose()].filter(([, id]) => !id).map(([f]) => f);
  assert.deepStrictEqual(none, [], 'whose is it? A file that is one entity\'s own goes to apps/, its name begun with the number of that entity; one the whole site stands on says it in its first lines, as in "// https://mench.com/@4341 Interactions" (apps/6287.code.js): ' + none.join(', '));
});

test('every file of apps/ is in the index, and the index names no file that is not there', () => {
  const index = read('apps/README.md'), named = new Set([...index.matchAll(/`(\d+(?:\.[a-z0-9]+)*\.(?:json|js|css|md|yaml))`/g)].map(m => m[1]));
  const missing = apps.filter(f => !named.has(f)), gone = [...named].filter(f => !apps.includes(f));
  assert.deepStrictEqual(missing, [], 'say in apps/README.md which app each of these is, and what the file is: ' + missing.join(', '));
  assert.deepStrictEqual(gone, [], 'apps/README.md names files that are not in apps/: ' + gone.join(', '));
  for (const id of new Set(apps.map(f => f.split('.')[0]))) assert.ok(new RegExp('^\\| ' + id + ' \\|', 'm').test(index), 'the app ' + id + ' has no line in the table of apps/README.md');
});

test('every app\'s file begins with the address of the intent that says what the app does', () => {
  const without = apps.filter(f => /\.md$/.test(f)).filter(f => !/^What it does, for whoever uses it: https:\/\/mench\.com\/[A-Za-z0-9]{1,119}$/m.test(read('apps/' + f).split('\n').slice(0, 14).join('\n')));
  assert.deepStrictEqual(without, [], 'what an app does is said on Mench: lay an intent for it in tray.js (https://mench.com/SayWhatAnAppDoesInAnIntent), and give its address in the first lines of ' + without.join(', '));
});

test('the page is its parts: each listed once, each there, none left out', () => {
  assert.ok(!has('web/app.js'), 'web/app.js is no longer a file: the page is written in page/ and apps/<id>.page.js, and joined by pageparts.js. Put what you changed into the part it belongs to (node pageparts.js <a name> finds it) and remove web/app.js.');
  const order = JSON.parse(read('page/order.json'));
  assert.strictEqual(new Set(order).size, order.length, 'page/order.json lists a part twice');
  for (const f of order) { assert.ok(has(f), 'page/order.json lists ' + f + ', which is not there'); assert.ok(read(f).endsWith('\n'), f + ' does not end with a new line: the next part would begin on its last line'); }
  const there = [...ls('page').filter(f => /\.js$/.test(f) && !isTest(f)).map(f => 'page/' + f), ...apps.filter(isPagePart).map(f => 'apps/' + f)];
  const unlisted = there.filter(f => !order.includes(f)), stray = order.filter(f => !there.includes(f));
  assert.deepStrictEqual(unlisted, [], 'a part of the page that page/order.json does not list is never sent to a browser: ' + unlisted.join(', '));
  assert.deepStrictEqual(stray, [], 'page/order.json lists files that are not parts of the page: ' + stray.join(', '));
});

test('the parts make one program', () => {
  let acorn; try { acorn = require('acorn'); } catch (e) { return console.log('layout: the joined page was not parsed (no parser here: npm install brings acorn)'); }
  const page = require('./pageparts'), code = page.code();
  try { acorn.parse(code, { ecmaVersion: 'latest' }); }
  catch (e) { const w = e.loc ? page.where(e.loc.line) : null; throw new Error('the joined page is not a program: ' + e.message + (w ? ' (' + w.file + ', line ' + w.line + ')' : '')); }
  for (const f of page.files()) { try { acorn.parse(page.read(f), { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch (e) { throw new Error(f + ' does not begin and end between two statements: ' + e.message); } }
  assert.strictEqual(page.where(1), null); assert.deepStrictEqual(page.where(2), { file: page.files()[0], line: 1 });
});

// Every source of the server and its tools, tests among them: what Node itself loads.
const sources = [];
(function walk(dir) { for (const f of ls(dir)) { if (!dir && /^(node_modules|\.git|genie|coverage|web)$/.test(f)) continue; const p = dir ? dir + '/' + f : f; if (fs.statSync(path.join(ROOT, p)).isDirectory()) walk(p); else if (/\.js$/.test(f)) sources.push(p); } })('');

test('a comment, and a page beside the code, says what the code does and why, and not who asked for it or on which day: the commit says that', () => {
  const day = '\\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December)', asked = new RegExp('(?:Shervin|Since|Until|since|until|before|Before)[, ]+(?:(?:on|at) )?' + day + '|\\(' + day + '(?: \\d{4})?[,:)]|Shervin, (?:that day|\\d{1,2}[:.])');
  const odd = [];
  for (const f of [...sources, 'web/styles.css', ...apps.filter(f => /\.css$/.test(f)).map(f => 'apps/' + f)]) { if (f === 'layout.test.js') continue;
    for (const m of read(f).matchAll(/\/\*[\s\S]*?\*\/|(?:^[ \t]*\/\/[^\n]*\n)+|[ \t]\/\/ [^\n]*/gm)) { const w = asked.exec(m[0].replace(/\s*\n\s*(?:\/\/)?\s*/g, ' ')); if (w) odd.push(f + ': "' + w[0] + ' ..."'); } }
  for (const f of [...ls('').filter(x => /\.md$/.test(x)), ...ls('docs').map(x => 'docs/' + x), ...ls('apps').filter(x => /\.md$/.test(x)).map(x => 'apps/' + x)]) read(f).split('\n').forEach((l, i) => { const w = asked.exec(l); if (w) odd.push(f + ', line ' + (i + 1) + ': "' + w[0] + ' ..."'); });
  assert.deepStrictEqual(odd, [], 'leave the day and the request to the message of the commit: ' + odd.slice(0, 12).join('; '));
});

// Whatever happens on Mench is an interaction, and all of them together are Mench (AGENTS.md). What each was called before stands in no file, but for the
// list of the words no text says (apps/3901966.test.js) and what changes a text of Mench that says one still (tray.js)
test('an interaction has one name, in the code, in the database and in these notes', () => {
  const OLD = /chain|ledger|void/i, NOTHING = /\bvoid(?= [\w(!\[])|(?:=> |<|\bRETURNS )void\b|'void'|avoid|Keychain|Knowledge/gi, odd = [];      // what JavaScript and SQL call nothing at all, what a style sheet keeps from happening, what Apple keeps passwords in, and what is known
  (function walk(dir) { for (const f of ls(dir)) { const p = dir ? dir + '/' + f : f; if (/^(node_modules|\.git|coverage)$/.test(f) || ['layout.test.js', 'apps/3901966.test.js', 'tray.js', 'package-lock.json'].includes(p)) continue;
    if (OLD.test(f)) odd.push(p + ' is named by one'); if (fs.statSync(path.join(ROOT, p)).isDirectory()) walk(p); else if (/\.(js|ts|css|html|json|md|sql|yml)$/.test(f)) read(p).split('\n').forEach((l, i) => { const w = OLD.exec(l.replace(NOTHING, '')); if (w) odd.push(p + ':' + (i + 1) + ' says ' + w[0]); }); } })('');
  assert.deepStrictEqual(odd, [], 'what happens on Mench is an interaction, what takes the place of another replaces it, what takes it away is a removal, what no longer stands is archived, and all of them together are Mench: ' + odd.slice(0, 20).join('; '));
});

// The three caches are mench.active_entities, mench.active_intents and mench.active_links in SQL. In the code mench.entities(q, …), mench.intents(…) and mench.links(…) ask them, and stay
test('SQL calls each table by its name: what is active stands in mench.active_entities, mench.active_intents and mench.active_links', () => {
  const OLDER = /\b(?:FROM|JOIN|INTO|UPDATE|TABLE|TRUNCATE|ONLY|ON) +mench\\?\.(?:entities|intents|links)\b(?!\(q\b)|, *mench\\?\.(?:entities|intents|links) +[a-z]\w?\b/, odd = [];
  for (const f of [...sources, 'db/schema.sql', 'db/first.sql']) if (f !== 'layout.test.js') read(f).split('\n').forEach((l, i) => { if (OLDER.test(l)) odd.push(f + ':' + (i + 1)); });
  assert.deepStrictEqual(odd, [], 'say mench.active_entities, mench.active_intents or mench.active_links in ' + odd.slice(0, 20).join(', '));
});

test('every require() names a file that is there', () => {
  const lost = [];
  for (const f of sources) for (const m of read(f).matchAll(/\brequire\(\s*(['"])(\.{1,2}\/[^'"]+)\1\s*\)/g)) {
    const at = path.join(path.dirname(path.join(ROOT, f)), m[2]);
    if (![at, at + '.js', at + '.json', path.join(at, 'index.js')].some(p => fs.existsSync(p) && fs.statSync(p).isFile())) lost.push(f + ' requires ' + m[2]);
  }
  assert.deepStrictEqual(lost, [], 'a file that moved is required by its old name (apps/README.md says where each went): ' + lost.join('; '));
});

test('every shared module is named in docs/files.md', () => {
  const guide = read('docs/files.md'), shared = ls('').filter(f => /^[a-z0-9]+\.js$/.test(f)), unnamed = shared.filter(f => !guide.includes('`' + f + '`'));
  assert.deepStrictEqual(unnamed, [], 'a module at the root is what the whole site stands on: say in one line of docs/files.md what it is. What is one entity\'s own goes to apps/ under its number instead: ' + unnamed.join(', '));
});

test('every Markdown file points to the About page', () => {
  const docs = [];
  (function walk(dir) { for (const f of ls(dir)) { if (!dir && /^(node_modules|\.git|coverage)$/.test(f)) continue; const p = dir ? dir + '/' + f : f; if (fs.statSync(path.join(ROOT, p)).isDirectory()) walk(p); else if (/\.md$/.test(f)) docs.push(p); } })('');
  const without = docs.filter(f => !read(f).includes('https://mench.com/about'));
  assert.ok(docs.length >= 7, 'the Markdown files were not found');
  assert.deepStrictEqual(without, [], 'say near the top where what Mench is gets said in full, https://mench.com/about: ' + without.join(', '));
});

test('npm test runs every test file, wherever it lies', () => {
  assert.strictEqual(JSON.parse(read('package.json')).scripts.test, 'node tools/test.js');
  const run = require('./tools/test.js').tests();
  for (const f of ['layout.test.js', 'engine/mench.test.js', 'apps/3897375.dates.test.js', 'page/ago.test.js']) assert.ok(run.includes(f), f + ' is not among the tests that are run');
  assert.ok(!run.some(f => f.includes('node_modules')), 'what is installed is not this package\'s to test');
});

console.log(process.exitCode ? 'layout: some tests failed' : 'layout: ' + passed + ' tests passed');
