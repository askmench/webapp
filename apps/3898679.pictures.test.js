// The picture something new is given where nobody chose one (apps/3898679.pictures.js). Run: node apps/3898679.pictures.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), pictures = require('./3898679.pictures'), held = require('./3898679.pictures.test.json'), { fits } = require('../tools/standin');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const root = path.join(__dirname, '..'), files = [...fs.readdirSync(root).filter(f => /\.js$/.test(f)), ...['apps', 'page'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => /\.js$/.test(f)).map(f => d + '/' + f))].filter(f => !/\.test\.js$|^tray\.js$/.test(f)), read = f => fs.readFileSync(path.join(root, f), 'utf8');

(async () => {
  await test('Mench says what each kind of thing looks like, and one it does not name goes on as it was', async () => {
    const entities = { 1: ['PicturesForNewThings', ''], 5: ['PictureOfAPerson', '\u{1F984}'], 6: ['PictureOfAnAIModel', 'far fa-brain'] }, links = [5, 6].map((entity_out, i) => ({ id: 60 + i, type: 4230, entity_in: 1, entity_out, intent_in: null, intent_out: null, num: i, value: null }));
    const q = async (sql, p = []) => (/AS born, c\.id/.test(sql) ? [{ id: 1, born: 'picturesfornewthings', live: true }] : /FROM mench\.active_links/.test(sql) ? links.filter(fits(sql, p, 'l')).map(l => ({ id: l.entity_out, born: entities[l.entity_out][0].toLowerCase(), cover: entities[l.entity_out][1] }))
      : /FROM mench\.interactions/.test(sql) ? [[5, 'far fa-at'], [5, '\u{1F984}'], [6, 'far fa-robot'], [6, 'far fa-brain']].map(([id, cover]) => ({ id, cover })) : []);
    require('../born').forget(); assert.strictEqual(pictures.picture('PictureOfAPerson'), 'far fa-at'); await pictures.look(q);
    assert.deepStrictEqual([pictures.picture('PictureOfAPerson'), pictures.picture('pictureofanaimodel'), pictures.picture('PictureOfAWebPage'), pictures.picture('PictureOfNothing')], ['\u{1F984}', 'far fa-brain', 'far fa-globe', '']);
    // what somebody chose is told from what a thing was given because nobody did, today or before the picture was changed
    assert.deepStrictEqual(['far fa-brain', 'far fa-robot', '', null, 'far fa-star', 'far fa-at'].map(c => pictures.plain(c, ['PictureOfAnAIModel'])), [true, true, true, true, false, false]);
  });
  await test('every kind the code asks for is one a test knows and the page is told, and nothing else is', () => {
    const asked = new Set(files.flatMap(f => [...read(f).matchAll(/'(PictureOf[A-Za-z]+)'/g)].map(m => m[1]))); assert.deepStrictEqual([...asked].filter(k => !held[k]).sort(), [], 'lay it in tray.js, and add it to 3898679.pictures.test.json'); assert.deepStrictEqual(Object.keys(held).filter(k => !asked.has(k)), [], 'nothing asks for it any more');
    const words = /const WORDS = \{[^\n]*/.exec(read('server.js'))[0]; for (const f of files.filter(x => /\.page\.|^page\//.test(x))) for (const m of read(f).matchAll(/word\('(PictureOf[A-Za-z]+)'\)/g)) assert.ok(words.includes(m[1] + ': 0'), f + ' asks for ' + m[1] + ', which no page is told');
  });
  await test('no file types the picture of what it makes', () => {
    // an example of how an icon is written, for whoever types one; an icon a page draws; and what the page loads the icons' fonts with
    const KNOWN = /such as far fa-|such as \\?"far fa-|far fa-unicorn|<code>far|coverIcon\('far fa-|'far fa-' \+|new Set\(\['far fa-check'/;
    const typed = []; for (const f of files.filter(x => !/\.menus\.js$/.test(x))) read(f).split('\n').forEach((l, i) => { const code = l.replace(/^\s*(\/\/|\*|\/\*).*$/, '').replace(/\s\/\/ .*$/, ''); if (/fa[rslbd] fa-[a-z]/.test(code) && !KNOWN.test(code)) typed.push(f + ':' + (i + 1) + '  ' + code.trim().slice(0, 90)); });
    assert.deepStrictEqual(typed, [], 'a picture of something new is chosen on Mench: lay its kind under @PicturesForNewThings (tray.js) and ask for it by picture()');
  });
  console.log('pictures: ' + passed + ' tests passed');
})();
