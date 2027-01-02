// An error that comes back again and again (apps/3904955.errors.js). What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), errors = require('./3904955.errors');
const HOUR = 3600000;

test('one kind is what is said without what differs from one time to the next, and holds nothing of anybody', () => {
  const same = (...lines) => assert.strictEqual(new Set(lines.map(errors.kindOf)).size, 1, lines.map(errors.kindOf).join(' | '));
  same('[ratings] the reading for member 1 failed: x is not a function', '[ratings] the reading for member 9182 failed: x is not a function');
  same('[mail] ana@example.com was not written to: 550 "no such box"', '[mail] ben.k+x@mail.org was not written to: 550 "gone"');
  same('[pms] @GuestyCanada: https://open.guesty.com/v1/a?b=1 answered 502', '[pms] @HostawayTwo: https://api.hostaway.com/ answered 502');
  same('[ai] #ANote was not read (interaction 7890123)', '[ai] #Other.x was not read (interaction 12)');
  assert.notStrictEqual(errors.kindOf('[ratings] the reading failed'), errors.kindOf('[mail] the reading failed'));
  assert.ok(!/ana|9182|550|7890123/.test(errors.kindOf('[mail] ana@example.com, member 9182: 550 (interaction 7890123)')));
  assert.strictEqual(errors.kindOf('one\n    at two (three.js:4:5)'), 'one', 'where it came from is in the log');
});
test('a kind that comes as often within a day as the number says is named, and no more once it stayed away', () => {
  let t = 1e12; const e = errors({ now: () => t });
  e.heard('[ratings]', new Error('no key for member 1')); t += HOUR / 2; e.heard('[ratings] no key for member 2'); e.heard('[other] once'); assert.deepStrictEqual(e.again(), []);
  t += HOUR / 2; e.heard('[ratings] no key for member 3'); assert.deepStrictEqual(e.again(), [{ kind: '[ratings] no key for member …', times: 3 }]);
  t += 23.4 * HOUR; assert.deepStrictEqual(e.again(), [], 'the first of them was more than a day ago');
});
test('an error is of the entity whose file says it, and of nobody where none of this code does', () => {
  const at = (...files) => ['Error', ...files.map(f => '    at f (' + require('path').join(__dirname, '..', f) + ':3:4)')].join('\n'), whose = f => ({ 'apps/7887041.js': '7887041', 'memory.js': '4341' })[f];
  assert.deepStrictEqual([errors.saidBy(at('apps/3904955.errors.js', 'apps/7887041.js', 'server.js'), whose), errors.saidBy(at('memory.js'), whose), errors.saidBy('Error\n    at console.error (' + require('path').join(__dirname, '..', 'server.js') + ':24:1)\n    at node:internal/timers:5:6', whose), errors.saidBy(undefined, whose)], [7887041, 4341, 0, 0]);
  assert.strictEqual(errors.saidBy(new Error().stack), 3904955, 'by the number in the name of the file');
});
test('the kinds that came last are the ones that are held', () => {
  const e = errors(), word = i => 'abcdefghij'[i % 10] + 'abcdefghij'[Math.floor(i / 10) % 10] + 'abcdefghij'[Math.floor(i / 100) % 10];
  for (let k = 0; k < 3; k++) e.heard('early'); for (let i = 0; i < 400; i++) e.heard('kind ' + word(i)); assert.deepStrictEqual(e.again(), []);
});
if (process.env.MENCH_TEST_PG) test('each time one comes stands on Mench, until it came as often as the number says, and the next server knows it', async () => {
  const fs = require('fs'), path = require('path'), { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const make = async h => Number((await q(`SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h]))[0].id), site = await make('Site'), list = await make('ErrorsThatCame'), app = await make('TestCases'), said = [], at = { q, pool, site, list, app };
    const rows = async () => (await q(`SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2 AND entity_creator = $3 ORDER BY id`, [list, app, site])).map(r => r.value), ago = async (kind, ms) => q(`SELECT mench.append($1, $1, 4230, p_entity_in => $2, p_entity_out => $3, p_value => $4, p_time => now() - $5 * interval '1 ms')`, [site, list, app, kind, ms]);
    await ago('[old] gone since', 30 * HOUR); await ago('[ratings] no key for member …', 5 * HOUR);
    const e = errors({ log: x => said.push(x) }); e.heard('[ratings] no key for member 7'); assert.deepStrictEqual(e.again(), []);
    assert.strictEqual(await e.keep(at), 1, 'one of the last day; the older one is taken back'); assert.deepStrictEqual(await rows(), Array(2).fill('[ratings] no key for member …'), 'and what was heard before Mench could be written to stands beside it');
    const settled = async n => { for (let i = 0; i < 100 && (await rows()).length !== n; i++) await new Promise(r => setTimeout(r, 20)); return (await rows()).length; };
    e.heard('[ratings] no key for member 9'); assert.strictEqual(await settled(3), 3); assert.deepStrictEqual(e.again(), [{ kind: '[ratings] no key for member …', times: 3 }]);
    e.heard('[ratings] no key for member 10'); e.heard('[mail] ana@example.com was not written to'); assert.strictEqual(await settled(4), 4, 'the fourth is counted here and written no more'); await new Promise(r => setTimeout(r, 60)); assert.deepStrictEqual((await rows()).slice(3), ['[mail] … was not written to']);
    const next = errors({ log: x => said.push(x) }); assert.strictEqual(await next.keep(at), 4); assert.deepStrictEqual(next.again(), [{ kind: '[ratings] no key for member …', times: 3 }], 'the server after it knows');
    // two servers at once write no more of a kind than the number says
    const both = [errors({ log: x => said.push(x) }), errors({ log: x => said.push(x) })]; for (const x of both) await x.keep(at); for (const x of both) { x.heard('[pms] x'); x.heard('[pms] x'); } await settled(7); await new Promise(r => setTimeout(r, 80)); assert.strictEqual((await rows()).filter(v => v === '[pms] x').length, 3);
    // what broke on a page stands between the list and the app that was open, after the kind of device, and is one kind whichever that was. The next server knows where
    const app$ = await make('Tasks'), KIND = "x is not a function, in taskRow (apps/1.page.js)", e$ = both[0], pages = async () => (await q(`SELECT entity_out AS app, value FROM mench.active_links WHERE entity_in = $1 AND value LIKE '%' || $2 ORDER BY id`, [list, KIND])).map(r => [Number(r.app), r.value]);
    for (const on of ['iphone', 'mac', 'iphone', 'iphone']) e$.came(KIND, { of: 1, app: app$, on }); for (let i = 0; i < 100 && (await pages()).length !== 3; i++) await new Promise(r => setTimeout(r, 20)); await new Promise(r => setTimeout(r, 60)); assert.deepStrictEqual((await pages()).map(String).sort(), ['iphone', 'mac', 'iphone'].map(on => String([app$, errors.ON.say(on, KIND)])).sort());
    assert.deepStrictEqual(e$.again().filter(x => x.on), [{ kind: KIND, times: 4, on: ['iphone', 'mac'], app: [app$] }]); const knows = errors({ log: x => said.push(x) }); await knows.keep(at); assert.deepStrictEqual(knows.again().filter(x => x.on).map(x => ({ ...x, on: [...x.on].sort() })), [{ kind: KIND, times: 3, on: ['iphone', 'mac'], app: [app$] }]);
    // where a loop repairs them they stand with it, with whose they are, and what stood there is known at a start
    const its = [], third = errors({ log: x => said.push(x) }), before = (await rows()).length; assert.strictEqual(await third.keep({ ...at, loop: { there: async () => [{ kind: '[loop] z', time: new Date() }, { kind: '[loop] z', time: new Date() }], put: async (kind, of) => its.push([kind, of > 0]) > 0 } }), before + (await pages()).length + 2); third.heard('[loop] z'); await new Promise(r => setTimeout(r, 60)); assert.deepStrictEqual([its, (await rows()).length, third.again().some(x => x.kind === '[loop] z')], [[['[loop] z', true]], before, true]);
    assert.deepStrictEqual(said, []); await q('ALTER TABLE mench.active_links RENAME TO elsewhere'); next.heard('[db] y'); await new Promise(r => setTimeout(r, 80)); assert.ok(said.length === 1 && /was not written/.test(said[0]), 'one that cannot be written is a line of the log, and no error of its own');
  } finally { await pool.end(); }
});
