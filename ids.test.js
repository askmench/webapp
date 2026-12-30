// ids.js: an entity the code knows by its number is named there, and its number is typed nowhere else. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('./ids'), acorn = require('./tools/words.js').findAcorn(), { WORDS, CALLED, all, ...NAMES } = ID;
if (!acorn) { console.log('ids: not read (no parser here: npm install brings acorn)'); process.exit(0); }
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const files = ['.', 'apps', 'page', 'engine', 'tools', 'db'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.posix.join(d, f)))
  .filter(f => !['ids.js', 'tray.js'].includes(f));      // (the tray names an entity by its number for a day)
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

t('one name for a number, and one number for a name', () => {
  const by = new Map(); for (const [name, id] of Object.entries(NAMES)) { assert.ok(Number.isInteger(id) && id > 1000, name); assert.ok(!by.has(id), name + ' and ' + by.get(id) + ' are one entity'); by.set(id, name); }
  for (const id of [...Object.values(NAMES), ...Object.values(WORDS), ...Object.values(CALLED)]) assert.ok(all.includes(id), id + ' stays on Mench');
});

t('no other file types one', () => {
  const known = new Map([...Object.entries(CALLED), ...Object.entries(NAMES), ...Object.entries(WORDS)].filter(([, id]) => id % 1000).map(([name, id]) => [id, name])), typed = [];      // (5000 is a number like any other too)
  const SQL = /mench\.|\btype\b|\bentity_(in|out)\b|\bintent_(in|out)\b/;
  for (const f of files) {
    const page = /^page\/|\.page\.([a-z]+\.)?js$/.test(f), src = page ? '(async () => {' + read(f) + '\n})' : read(f), say = (at, id) => typed.push(f + ':' + src.slice(0, at).split('\n').length + ' ' + id + ' is ' + known.get(id));
    for (const k of acorn.tokenizer(src, { ecmaVersion: 'latest', allowHashBang: true })) {
      if (k.type.label === 'num' && known.has(k.value)) say(k.start, k.value);
      else if (['string', 'template'].includes(k.type.label) && SQL.test(k.value || '')) for (const m of k.value.matchAll(/(?<![\w.#\/@-])\d{4,7}(?![\w-])/g)) if (known.has(Number(m[0]))) say(k.start + m.index, Number(m[0]));
    }
  }
  assert.deepStrictEqual(typed, [], 'take it from ids.js by its name');
});

t('every name is one the code asks for: the list only gets shorter', () => {
  const asked = new Set(); for (const f of [...files, 'ids.js']) { const src = read(f); for (const m of src.matchAll(/\bID\.([A-Z][A-Z0-9_]*)/g)) asked.add(m[1]); for (const m of src.matchAll(/\{([^{}]*)\} = (?:ID;|require\('\.\.?\/ids'\))/g)) for (const x of m[1].split(',')) asked.add(x.split(':')[0].trim()); }
  assert.deepStrictEqual(Object.keys(NAMES).filter(k => !asked.has(k)), [], 'take it out of ids.js');
  const said = files.filter(f => f !== 'ids.js').map(read).join('\n'); assert.deepStrictEqual(Object.keys(CALLED).filter(k => !new RegExp('\\b' + k + '\\b', 'i').test(said)), [], 'nothing asks for it: take it out of CALLED');
});
console.log('ids: ' + Object.keys(NAMES).length + ' entities known by their number, each named once: ' + n + ' tests passed');
