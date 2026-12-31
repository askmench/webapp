// Memory (memory.js): what is read of Mench's entities is read once, dropped when an interaction changes it, and read again
// behind whoever asks once it is five minutes old. Run: node memory.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), memory = require('./memory');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
const LIST = 'SELECT u.id, u.name FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out WHERE l.entity_in = $1', ONE = 'SELECT id, name FROM mench.active_entities WHERE id = ANY($1)', CALLED = 'SELECT id, name FROM mench.active_entities WHERE lower(handle) = ANY($1)';
// a Mench of three entities, two of them placed under entity 900
const world = () => { const w = { t: 1e6, asked: 0, names: { 101: 'A', 102: 'B', 103: 'C' }, under: [101, 102], fail: false };
  w.kept = memory({ now: () => w.t, q: async (sql, args) => { w.asked++; await null; if (w.fail) throw new Error('away'); const row = id => ({ id: String(id), name: w.names[id] }); return sql === LIST ? w.under.map(row) : sql === ONE ? args[0].map(row) : [row(103)]; } });
  w.menu = () => w.kept.made('menu', async () => { w.made = (w.made || 0) + 1; return (await w.kept(LIST, [900])).map(r => r.name).join('') + (await w.kept(ONE, [[103]]))[0].name; });
  w.rest = () => new Promise(r => setTimeout(r, 5)); return w; };

test('the database is asked once, however many ask, and what is handed out can be changed by whoever has it', async () => {
  const w = world(), [a, b] = await Promise.all([w.kept(LIST, [900]), w.kept(LIST, [900])]); a[0].name = 'changed';
  assert.strictEqual(b[0].name, 'A'); assert.strictEqual((await w.kept(LIST, [900]))[0].name, 'A'); assert.strictEqual(w.asked, 1);
});
test('an entity given another name drops what holds it, and an interaction about something else drops nothing', async () => {
  const w = world(); await w.kept(LIST, [900]); await w.kept(ONE, [[103]]);
  w.kept.changed([[555, null, '@somebody'], [555, 556]]); await w.kept(LIST, [900]); assert.strictEqual(w.asked, 2);
  w.names[101] = 'A2'; w.kept.changed([[101, null, '@a']]); assert.strictEqual((await w.kept(LIST, [900]))[0].name, 'A2'); await w.kept(ONE, [[103]]); assert.strictEqual(w.asked, 3);
});
test('a link placed under a list drops the list, and one placed under what the list holds does not', async () => {
  const w = world(); await w.kept(LIST, [900]); w.kept.changed([[101, 777]]); await w.kept(LIST, [900]); assert.strictEqual(w.asked, 1);
  w.under = [102, 101]; w.kept.changed([[900, 102]]); assert.deepStrictEqual((await w.kept(LIST, [900])).map(r => r.name), ['B', 'A']);
});
test('what is read of every record there ever was follows a link too, as what is read of the links of today does', async () => {
  const EVER = 'SELECT c.entity_out AS id, (SELECT bc.value FROM mench.interactions bc WHERE bc.id = u.id) AS born, c.value FROM mench.interactions c JOIN mench.active_entities u ON u.id = c.entity_out WHERE c.entity_in = $1', BIRTH = 'SELECT u.id, (SELECT bc.value FROM mench.interactions bc WHERE bc.id = u.id) AS born FROM mench.active_entities u WHERE u.id = $1';
  let asked = 0; const kept = memory({ q: async () => { asked++; return []; } });
  await kept(EVER, [900]); await kept(BIRTH, [900]); assert.strictEqual(asked, 2); kept.changed([[900, 101]]); await kept(EVER, [900]); assert.strictEqual(asked, 3, 'the value of a link under the list changed'); await kept(BIRTH, [900]); assert.strictEqual(asked, 3, 'a birth never changes');
});
test('an entity looked for by a handle is looked for again once something takes that handle', async () => {
  const w = world(); await w.kept(CALLED, [['tasks']]); w.kept.changed([[888, null, '@Tasks']]); await w.kept(CALLED, [['tasks']]); assert.strictEqual(w.asked, 2);
});
test('what is made of such answers is made once, and again only when one of them changed', async () => {
  const w = world(); assert.strictEqual(await w.menu(), 'ABC'); await w.menu(); w.kept.changed([[555, 556]]); await w.menu(); assert.strictEqual(w.made, 1);
  w.names[103] = 'C2'; w.kept.changed([[103, null, '@c']]); assert.strictEqual(await w.menu(), 'ABC2'); assert.strictEqual(w.made, 2); assert.strictEqual(w.asked, 3, 'only what changed is asked for again');
  const whole = () => w.kept.made('whole', async () => '<' + await w.menu() + '>'); assert.strictEqual(await whole(), '<ABC2>'); w.names[101] = 'A2'; w.kept.changed([[101, null, '@a']]); assert.strictEqual(await whole(), '<A2BC2>', 'what is made of something made follows it');
});
test('after five minutes the old answer is given at once, and the new one from then on', async () => {
  const w = world(); await w.menu(); w.names[101] = 'A2'; w.t += 299000; await w.menu(); await w.rest(); assert.strictEqual(w.asked, 2);
  w.t += 2000; assert.strictEqual(await w.menu(), 'ABC'); await w.rest(); assert.strictEqual(await w.menu(), 'A2BC'); assert.strictEqual(w.asked, 4);
});
test('a database that is away leaves what was read as it is, and what was never read is asked for again', async () => {
  const w = world(); await w.kept(LIST, [900]); w.fail = true; w.t += 400000; assert.strictEqual((await w.kept(LIST, [900])).length, 2); await w.rest();
  await assert.rejects(() => w.kept(ONE, [[103]])); await assert.rejects(() => w.kept.made('x', () => w.kept(ONE, [[103]]))); w.fail = false; assert.strictEqual((await w.kept(ONE, [[103]]))[0].name, 'C'); assert.strictEqual((await w.kept.made('x', () => w.kept(ONE, [[103]]))).length, 1);
});
test('one page asks each question once, until it writes or two seconds have passed; a question that writes is asked each time', async () => {
  const w = world(), ask = () => w.kept.once(ONE, [[101]]);
  await ask(); await ask(); assert.strictEqual(w.asked, 2, 'kept with no page in hand');
  await w.kept.page(async () => { const [a, b] = await Promise.all([ask(), ask()]); a[0].name = 'changed'; assert.strictEqual(b[0].name, 'A'); assert.strictEqual((await ask())[0].name, 'A'); assert.strictEqual(w.asked, 3);
    w.kept.wrote(); await ask(); assert.strictEqual(w.asked, 4); w.t += 2001; await ask(); assert.strictEqual(w.asked, 5);
    await w.kept.once('SELECT mench.append(1)', []); await w.kept.once('SELECT mench.append(1)', []); assert.strictEqual(w.asked, 7);
    w.fail = true; w.kept.wrote(); await assert.rejects(ask); w.fail = false; assert.strictEqual((await ask())[0].name, 'A', 'a question that failed was kept'); });
  await w.kept.page(ask); assert.strictEqual(w.asked, 10, 'what one page asked was kept for another');
});
test('more changes than can be told drop everything', async () => { const w = world(); await w.menu(); w.kept.changed(null); await w.menu(); assert.strictEqual(w.asked, 4); });

test('no two places keep something under one name: the second would be handed what the first made', () => {
  const fs = require('fs'), path = require('path'), at = new Map();
  for (const f of ['.', 'apps'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(x => x.endsWith('.js') && !/\.(test|page|menus|browser)\./.test(x)).map(x => path.join(d, x)))) fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').forEach((l, i) => { for (const m of l.matchAll(/\bmade\('([^']+)',/g)) at.set(m[1], [...(at.get(m[1]) || []), f + ':' + (i + 1)]); });
  assert.ok(at.size > 20); assert.deepStrictEqual([...at].filter(([, all]) => all.length > 1), []);
});

(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('memory: ' + passed + ' tests passed'); })();
