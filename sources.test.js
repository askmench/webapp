// https://mench.com/@3904955 Mench Tests
// What holds for every source of the site, whoever wrote it. Run: node sources.test.js
//
// Several hands write these files at once. A name given to two functions in one scope is no error to JavaScript: the later one
// silently takes the place of the earlier, and whatever called the earlier now calls the other. It happened: a list of approved
// changes was answered by the function that lists the ones still waiting, showed nothing, and no test said so. A name said twice in one
// object is the same mistake: what a file gives under it is the later one.
//
// The check needs a parser (acorn, a development package). Without one it is skipped, and says so.
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// Every source: the server's files, each app's own (apps/), the engine's, the page's and the tools', tests among them.
const inDir = dir => fs.existsSync(path.join(__dirname, dir)) ? fs.readdirSync(path.join(__dirname, dir)).filter(f => /\.js$/.test(f)).sort().map(f => (dir === '.' ? '' : dir + '/') + f) : [];
const ENTITIES = ['.', 'apps', 'engine', 'web', 'page', 'tools'].flatMap(inDir);

// The names given to two functions in one scope of a source, or said twice in one object: [[name, line of the first, line of the second]].
// A scope is the body of the file, of a function or of a block; a function inside another has a scope of its own.
function twice(acorn, src) {
  const out = [], ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true, allowHashBang: true });
  const scope = named => { const seen = new Map(); for (const [name, n] of named) if (seen.has(name)) out.push([name, seen.get(name), n.loc.start.line]); else seen.set(name, n.loc.start.line); };
  const walk = n => { if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Program' || n.type === 'BlockStatement') scope(n.body.filter(x => x.type === 'FunctionDeclaration' && x.id).map(x => [x.id.name, x]));
    if (n.type === 'ObjectExpression') scope(n.properties.filter(x => x.type === 'Property' && !x.computed && x.kind === 'init').map(x => [String(x.key.name ?? x.key.value), x]));
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => x && typeof x.type === 'string' && walk(x)); else if (v && typeof v.type === 'string') walk(v); } };
  walk(ast);
  return out;
}

const acorn = require('./tools/words.js').findAcorn();
if (!acorn) console.log('entities: not read (no parser here: npm install brings acorn)');
else {
  test('a name given to two functions in one scope is found, and the same name in two scopes is not', () => {
    assert.deepStrictEqual(twice(acorn, 'function a() {}\nfunction b() {}\nfunction a() {}'), [['a', 1, 3]]);
    assert.deepStrictEqual(twice(acorn, 'function outer() {\n  async function list() {}\n  const x = 1;\n  async function list(more) {}\n}'), [['list', 2, 4]]);
    assert.deepStrictEqual(twice(acorn, 'function one() { function list() {} }\nfunction two() { function list() {} }\nconst list = () => 1;'), []);
    assert.deepStrictEqual(twice(acorn, 'function a() {}\nfunction a() {}\nfunction a() {}').length, 2);
    assert.deepStrictEqual(twice(acorn, 'x = { take: a,\n  mine, take };\ny = { take, ["take"]: 1, get mine() {} };'), [['take', 1, 2]]);
  });

  test('every entity is among those read', () => {
    for (const file of ['server.js', 'apps/3900164.js', 'engine/mench.js', 'page/start.js', 'apps/3897375.page.js', 'tools/words.js']) assert.ok(ENTITIES.includes(file), file + ' is not read');
  });

  test('no entity gives one name to two functions in one scope, or says one twice in an object', () => {
    const found = [];
    for (const file of ENTITIES) for (const [name, first, second] of twice(acorn, fs.readFileSync(path.join(__dirname, file), 'utf8'))) found.push(file + ': ' + name + ' at lines ' + first + ' and ' + second);
    // the page's parts are one scope once joined (pageparts.js): a name given in two of them is given twice
    const page = require('./pageparts'), at = line => { const w = page.where(line); return w ? w.file + ':' + w.line : 'line ' + line; };
    for (const [name, first, second] of twice(acorn, page.code())) found.push('the page: ' + name + ' at ' + at(first) + ' and ' + at(second));
    assert.deepStrictEqual(found, [], 'the later one takes the place of the earlier: give one of them another name. ' + found.join('; '));
  });
}

console.log(process.exitCode ? 'entities: some tests failed' : 'entities: ' + (acorn ? passed + ' tests passed' : 'skipped'));
