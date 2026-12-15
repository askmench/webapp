// What holds for every source of the site, whoever wrote it. Run: node sources.test.js
//
// Several hands write these files at once. A name given to two functions in one scope is no error to JavaScript: the
// later one silently takes the place of the earlier, and whatever called the earlier now calls the other. On 9 December
// apps/3900164.js held two functions called changesOf, and the list of the price changes an administrator approved was answered
// by the one that lists the changes still waiting: it showed nothing, and no test said so.
//
// The check needs a parser (acorn, a development package). Without one it is skipped, and says so.
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// Every source: the server's files, each app's own (apps/), the engine's, the page's and the tools', tests among them.
const inDir = dir => fs.existsSync(path.join(__dirname, dir)) ? fs.readdirSync(path.join(__dirname, dir)).filter(f => /\.js$/.test(f)).sort().map(f => (dir === '.' ? '' : dir + '/') + f) : [];
const SOURCES = ['.', 'apps', 'engine', 'web', 'page', 'tools'].flatMap(inDir);

// The names given to two functions in one scope of a source: [[name, line of the first, line of the second]].
// A scope is the body of the file, of a function or of a block; a function inside another has a scope of its own.
function twice(acorn, src) {
  const out = [], ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true, allowHashBang: true });
  const scope = body => { const seen = new Map();
    for (const n of body) if (n.type === 'FunctionDeclaration' && n.id) { if (seen.has(n.id.name)) out.push([n.id.name, seen.get(n.id.name), n.loc.start.line]); else seen.set(n.id.name, n.loc.start.line); } };
  const walk = n => { if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Program' || n.type === 'BlockStatement') scope(n.body);
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => x && typeof x.type === 'string' && walk(x)); else if (v && typeof v.type === 'string') walk(v); } };
  walk(ast);
  return out;
}

const acorn = require('./tools/words.js').findAcorn();
if (!acorn) console.log('sources: not read (no parser here: npm install brings acorn)');
else {
  test('a name given to two functions in one scope is found, and the same name in two scopes is not', () => {
    assert.deepStrictEqual(twice(acorn, 'function a() {}\nfunction b() {}\nfunction a() {}'), [['a', 1, 3]]);
    assert.deepStrictEqual(twice(acorn, 'function outer() {\n  async function list() {}\n  const x = 1;\n  async function list(more) {}\n}'), [['list', 2, 4]]);
    assert.deepStrictEqual(twice(acorn, 'function one() { function list() {} }\nfunction two() { function list() {} }\nconst list = () => 1;'), []);
    assert.deepStrictEqual(twice(acorn, 'function a() {}\nfunction a() {}\nfunction a() {}').length, 2);
  });

  test('every source is among those read', () => {
    for (const file of ['server.js', 'apps/3900164.js', 'engine/mench.js', 'page/start.js', 'apps/3897375.page.js', 'tools/words.js']) assert.ok(SOURCES.includes(file), file + ' is not read');
  });

  test('no source gives one name to two functions in one scope', () => {
    const found = [];
    for (const file of SOURCES) for (const [name, first, second] of twice(acorn, fs.readFileSync(path.join(__dirname, file), 'utf8'))) found.push(file + ': ' + name + ' at lines ' + first + ' and ' + second);
    // the page's parts are one scope once joined (pageparts.js): a name given in two of them is given twice
    const page = require('./pageparts'), at = line => { const w = page.where(line); return w ? w.file + ':' + w.line : 'line ' + line; };
    for (const [name, first, second] of twice(acorn, page.code())) found.push('the page: ' + name + ' at ' + at(first) + ' and ' + at(second));
    assert.deepStrictEqual(found, [], 'the later function takes the place of the earlier: give one of them another name. ' + found.join('; '));
  });
}

console.log(process.exitCode ? 'sources: some tests failed' : 'sources: ' + (acorn ? passed + ' tests passed' : 'skipped'));
