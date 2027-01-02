// Which numbers each app goes by (7885069.apps.js): read from the code as it is written, and shown as Mench has them. Run: node --test apps/7885069.apps.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const make = require('./7885069.apps'), ID = require('../ids'), { asksFor } = make;
const asks = name => 'req' + "uire('../" + name + "')";                // (written so that nobody takes it for a file this test asks for)

test('a file says the numbers it asks for where it asks for them: its server part by what it hands to the numbers, its page by decides and longest', () => {
  assert.deepStrictEqual([...asksFor(`const MOST = ${asks('numbers')}({ lines: 'LinesOfADay', wait: ['MinutesAnAnswerMayTake', 60000] }), other = { name: 'NoNumber' };\nconst L = ${asks('numbers')}({\n  told: 'RecordsLookedUpAtOnce' });`)], ['linesofaday', 'minutesananswermaytake', 'recordslookedupatonce']);
  assert.deepStrictEqual([...asksFor("const most = Number(longest('LinesShownOfADay')) || 8, few = decides('FacesInARow'), no = word('Tasks') + W('DayByDay');")], ['linesshownofaday', 'facesinarow']); assert.deepStrictEqual([...asksFor("numbers.choices('AIResponseDelay'); decides(name);")], []);
});

test('an app goes by what its files ask for, all of them but its tests, and a file of no app counts for none', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'numbers-')), put = (name, words) => fs.writeFileSync(path.join(folder, name), words);
  try {
    put('12.js', `const A = ${asks('numbers')}({ a: 'NumberOne' });`); put('12.page.js', "decides('NumberTwo'); decides('NumberOne');"); put('12.test.js', "decides('OnlyInATest');"); put('34.page.part.js', "longest('NumberThree')"); put('README.md', "decides('InNoCode')"); put('shared.js', "decides('OfNoApp')");
    const it = make({ q: async () => [], born: {}, folder }); assert.deepStrictEqual([...it.byApp()].map(([id, its]) => [id, [...its].sort()]), [['12', ['numberone', 'numbertwo']], ['34', ['numberthree']]]); assert.strictEqual(it.byApp(), it.byApp(), 'read once');
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
});

test('the code of this repository asks only for numbers the tests know, and Day by Day goes by its five', () => {
  const by = make({ q: async () => [], born: {} }).byApp(), known = new Set(Object.keys(require('../numbers.test.json')).map(h => h.toLowerCase()));
  assert.deepStrictEqual([...by].flatMap(([id, its]) => [...its].filter(h => !known.has(h)).map(h => id + ': ' + h)), [], 'what looks like a number in a file and is none would be counted for its app');
  assert.deepStrictEqual([...by.get('12775756')].sort(), ['interactionsreadofaweekormonth', 'linesofaday', 'linesofaweekormonth', 'linesshownofaday', 'recordslookedupatonce']); assert.ok(by.size > 100);
});

if (process.env.MENCH_TEST_PG) test('on a Mench: what an app goes by is shown as Mench has it now, by name, and one Mench holds no number for is left out', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, born = require('../born'), registry = require('../registry');
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'numbers-'));
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    await registry.write(pool, { domain: ID.ENTITY, creator: ID.ENTITY, by: '', entities: [{ handle: 'NumbersThatDecide', name: 'Numbers That Decide', cover: 'far fa-hashtag' }, { handle: 'TestLimits', name: 'Test Limits', cover: 'far fa-hashtag', under: [['NumbersThatDecide', 1]] }, { handle: 'OtherList', name: 'Other', cover: 'far fa-list' },
      { handle: 'ZebrasAtOnce', name: 'Zebras at Once', cover: 'far fa-hashtag', bio: 'How many zebras\nare shown.', under: [['TestLimits', 2, '40']] }, { handle: 'AntsAtOnce', name: 'Ants at Once', cover: 'far fa-hashtag', under: [['TestLimits', 1, '1,000'], ['OtherList', 1, '7']] }, { handle: 'NoNumberYet', name: 'No number', cover: 'far fa-hashtag', under: [['TestLimits', 3, 'soon']] }, { handle: 'OfAnotherApp', name: 'Of another', cover: 'far fa-hashtag', under: [['TestLimits', 4, '5']] }] }); born.forget();
    fs.writeFileSync(path.join(folder, '12.js'), `const A = ${asks('numbers')}({ a: 'ZebrasAtOnce', b: 'NoNumberYet', c: 'NeverLaid' });`); fs.writeFileSync(path.join(folder, '12.page.js'), "decides('AntsAtOnce')"); fs.writeFileSync(path.join(folder, '34.js'), "decides('OfAnotherApp')");
    const it = make({ q, born, folder }), rows = await it.of([12]), link = async h => String((await q(`SELECT l.id FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out JOIN mench.active_entities p ON p.id = l.entity_in WHERE lower(u.handle) = $1 AND lower(p.handle) = 'testlimits'`, [h]))[0].id);
    assert.deepStrictEqual(rows, [{ handle: 'AntsAtOnce', name: 'Ants at Once', about: '', value: '1,000', link: await link('antsatonce'), list: { handle: 'TestLimits', name: 'Test Limits' } }, { handle: 'ZebrasAtOnce', name: 'Zebras at Once', about: 'How many zebras are shown.', value: '40', link: await link('zebrasatonce'), list: { handle: 'TestLimits', name: 'Test Limits' } }]);
    assert.deepStrictEqual([(await it.of([12, 34])).map(x => x.handle), await it.of([99]), await it.of([])], [['AntsAtOnce', 'OfAnotherApp', 'ZebrasAtOnce'], [], []]);
  } finally { fs.rmSync(folder, { recursive: true, force: true }); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
