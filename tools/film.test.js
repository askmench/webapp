// tools/film.js and the drawings beside it: every film is drawn from its first moment to its last. Run: node tools/film.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const F = require('./film'), { acorn, names } = require('./names');
let passed = 0;
const t = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const films = F.films(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

t('there are films, each with a length and a drawing, by a name of small letters', () => {
  assert.ok(Object.keys(films).length > 0, 'no film is drawn');
  for (const [name, f] of Object.entries(films)) { assert.ok(/^[a-z]+$/.test(name), name + ' is the value of a link on Mench: small letters alone'); assert.ok(f.seconds > 0 && f.seconds <= 60, name + ' is ' + f.seconds + ' s long'); assert.strictEqual(typeof f.draw, 'function', name); }
});

t('every drawing runs from its first moment to its last, on a canvas that shows nothing', () => {
  const g = /** @type {any} */ (globalThis), had = { document: g.document, OffscreenCanvas: g.OffscreenCanvas, stage: g.stage };
  try {
    Object.assign(g, F.standIn()); for (const f of F.PARTS) { delete require.cache[require.resolve('./' + f)]; require('./' + f); }
    for (const name of Object.keys(g.stage.films)) for (const at of [0, .07, .21, .38, .5, .64, .83, .999]) try { g.stage.show(name, at); } catch (e) { throw new Error(name + ' at ' + at + ': ' + e.message); }
  } finally { Object.assign(g, had); }
});

t('the files of films take from the stage only what it gives, and the stage is the first part', () => {
  assert.strictEqual(F.PARTS[0], 'film.stage.js');
  const gives = new Set((/globalThis\.stage = \{ ([^}]+) \};/.exec(read('film.stage.js')) || ['', ''])[1].split(', '));
  assert.ok(gives.has('film') && gives.has('show') && gives.has('films'), 'the stage gives what a film is declared and shown by');
  for (const f of F.PARTS.slice(1)) { const takes = (/^const \{ ([^}]+) \} = [^\n]*\(globalThis\)\.stage;$/m.exec(read(f)) || ['', ''])[1].split(', ').filter(Boolean); assert.ok(takes.length, f + ' says on one line what it takes from the stage');
    assert.deepStrictEqual(takes.filter(n => !gives.has(n)), [], f + ' takes what the stage does not give'); }
});

t('each file is of @DrawnFilms, and every file of films is a part of the page', () => {
  const there = fs.readdirSync(__dirname).filter(f => /^film\.[a-z]+\.js$/.test(f) && !/\.test\.js$/.test(f)).sort();
  assert.deepStrictEqual(there, [...F.PARTS].sort(), 'a file of films that is no part, or a part that is no file');
  for (const f of ['film.js', ...F.PARTS]) assert.ok(read(f).startsWith('// https://mench.com/@12853345 '), f);
});

t('what the page is told to do names nothing but what a browser gives it', () => {
  if (!acorn) return;
  const src = (/\nasync function drive\(\) \{[\s\S]*?\n\}\n/.exec(read('film.js')) || [''])[0]; assert.ok(src, 'the page has its work');
  const { has, says } = names('(' + src.trim() + ')();'), given = new Set(Object.getOwnPropertyNames(globalThis));
  assert.deepStrictEqual([...says.keys()].filter(n => !has.has(n) && !given.has(n)), [], 'the page runs in a browser: what it needs of this file is sent with its address');
});

console.log('film: ' + passed + ' tests passed, ' + Object.keys(films).length + ' films');
