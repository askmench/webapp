// Memory (memory.js): what is read of Mench's entities is read once, dropped when an interaction changes it, and read again
// behind whoever asks once it is five minutes old; and what is made of intents is dropped by what is written about it.
// Run: node memory.test.js      What Mench is: https://mench.com/about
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
// A list whose answer is read as it is asked for, and comes once it is let through: what is written between the two is not in it
const slow = () => { const w = { t: 1e6, asked: 0, under: [101, 102], names: { 101: 'A', 102: 'B' }, gate: null }, called = rows => rows.map(r => r.name).join('');
  w.kept = memory({ now: () => w.t, q: async () => { w.asked++; const was = w.under.map(id => ({ id: String(id), name: w.names[id] })); await w.gate; return was; } });
  w.list = async () => called(await w.kept(LIST, [900])); w.made = () => w.kept.made('made of it', w.list); w.shut = () => { let go; w.gate = new Promise(r => { go = r; }); return () => { w.gate = null; go(); }; }; w.turn = () => new Promise(r => setImmediate(r)); return w; };
test('while a question is asked anew, nobody is handed what it said before, neither by itself nor in what is made of it', async () => {
  const w = slow(); assert.strictEqual(await w.made(), 'AB');
  w.under = [101]; w.kept.changed([[900, 102]]); let go = w.shut(); const first = w.made(); await w.turn(); const more = [w.made(), w.list()]; await w.turn(); go();
  assert.deepStrictEqual(await Promise.all([first, ...more]), ['A', 'A', 'A'], 'somebody was told what it said before'); assert.strictEqual(w.asked, 2, 'it is asked once for all of them');
  w.under = [102]; w.kept.changed([[900, 102]]); go = w.shut(); const other = w.list(); await w.turn(); const made = w.made(); await w.turn(); go(); assert.deepStrictEqual(await Promise.all([other, made]), ['B', 'B'], 'the same where somebody else asks it'); assert.strictEqual(w.asked, 3);
});
test('what is written while a question is asked has it asked again, also where it is about something the answer holds for the first time', async () => {
  const w = slow(); let go = w.shut(); const first = w.made(); await w.turn(); w.names[101] = 'A2'; w.kept.changed([[101, null, '@a']]); go(); assert.strictEqual(await first, 'AB', 'as it stood when it was asked'); assert.strictEqual(await w.made(), 'A2B'); assert.strictEqual(w.asked, 2);
  w.t += 400000; go = w.shut(); assert.strictEqual(await w.made(), 'A2B', 'it is read again behind whoever asks'); await w.turn(); w.names[102] = 'B2'; w.kept.changed([[102, null, '@b']]); const after = [w.made(), w.list()]; await w.turn(); go(); assert.deepStrictEqual(await Promise.all(after), ['A2B2', 'A2B2'], 'whoever came after that was written was told what was read before it'); assert.strictEqual(w.asked, 4);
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

// A Mench of intents, of which a question asks the likes: what each has, and who likes them
const LIKES = 'SELECT l.intent_in, count(*) AS n FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = 4983 GROUP BY 1';
const liked = () => { const w = { t: 1e6, asked: 0, n: 1, slow: 0, news: null };
  w.kept = memory({ now: () => w.t, told: async () => { if (w.news) { const n = w.news; w.news = null; w.kept.touched(n); } }, q: async () => { w.asked++; const n = w.n; await new Promise(r => setTimeout(r, 1)); w.t += w.slow; return [{ intent_in: '700', n: String(n) }]; } });
  w.made = (how, key = 'likes') => w.kept.made(key, async () => Number((await w.kept.asks(LIKES, [5]))[0].n), how); w.rest = () => new Promise(r => setTimeout(r, 6)); return w; };

test('which questions read intents is told from their words: a link that may hold one, an intent, an interaction that may name one', () => {
  const mench = require('./interactions'), { SOME } = mench, is = memory.intents, ask = (t, ...a) => { let sql; mench[t](async s => { sql = s; return []; }, ...a); return is(sql); };
  for (const [t, where] of [['links', { entity_in: 5, alone: true }], ['entities', { id: 5 }], ['interactions', { entity_in: 5, alone: true }], ['links', { with: { u: 'entity_out' }, entity_in: 5, alone: true }]]) assert.strictEqual(ask(t, where), false, t + JSON.stringify(where));
  for (const [t, where] of [['links', { entity_in: 5 }], ['links', { entity_in: 5, intent_in: SOME }], ['intents', { id: 5 }], ['interactions', { entity_creator: 5 }], ['links', { with: { p: 'intent_in' }, entity_in: 5, alone: true }]]) assert.strictEqual(ask(t, where), true, t + String(Object.keys(where)));
  assert.strictEqual(is(`SELECT u.id, (SELECT split_part(bc.value, E'\\n', 1) FROM mench.interactions bc WHERE bc.id = u.id) AS born FROM mench.active_entities u`), false, 'a birth is of its entity alone');
  let births; require('./born').intentsOf(async sql => { births = sql; return []; }, ['TermsofService']); assert.strictEqual(is(births), false, 'and which intent was born with a hashtag never changes');
  assert.strictEqual(is('SELECT 1 FROM mench.active_entities u JOIN mench.active_links l ON l.entity_out = u.id AND l.intent_in IS NULL AND l.intent_out IS NULL JOIN mench.active_links m ON m.entity_in = u.id'), true, 'one of its two links may hold an intent');
});
test('what is made of intents is made anew once anything is written, and only then', async () => {
  const w = liked(); assert.strictEqual(await w.made(), 1); w.n = 2; w.t += 200000; assert.strictEqual(await w.made(), 1, 'nothing was written'); assert.strictEqual(w.asked, 1);
  w.news = [999]; assert.strictEqual(await w.made(), 2, 'what is written is told before a copy is handed out'); assert.strictEqual(w.asked, 2);
  w.kept.touched(null); w.n = 3; assert.strictEqual(await w.made(), 3);
});
test('one that says what it is about is dropped by that, and by what its questions asked for or were answered with, and by nothing else', async () => {
  const w = liked(), how = { of: [42] }; await w.made(how); w.n = 2;
  for (const other of [999, 4984, 6]) { w.news = [other]; assert.strictEqual(await w.made(how), 1, 'dropped by ' + other); } assert.strictEqual(w.asked, 1);
  let n = 1; for (const its of [42, 5, 700]) { w.n = ++n; w.news = [999, its]; assert.strictEqual(await w.made(how), n, 'not dropped by ' + its); }
  const but = { of: [42], not: [5] }; await w.made(but, 'but'); w.news = [5]; w.n = 6; assert.strictEqual(await w.made(but, 'but'), 4, 'what it says it does not follow'); w.news = [700]; assert.strictEqual(await w.made(but, 'but'), 6);
  const f = { of: v => [v * 1000] }; w.n = 7; assert.strictEqual(await w.made(f, 'by what was made'), 7); w.n = 8; w.news = [7000]; assert.strictEqual(await w.made(f, 'by what was made'), 8);
});
test('who wrote something drops what is about them, and not what merely names them in an answer', async () => {
  const w = liked(), how = { of: [42] }; await w.made(how); w.n = 2; w.kept.touched([999], [5, 700, 1]); assert.strictEqual(await w.made(how), 1, 'whoever stands in a question or an answer wrote something else'); w.kept.touched([999], [42]); assert.strictEqual(await w.made(how), 2);
});
test('what is written while something is being made drops it only where it has to do with it', async () => {
  const w = liked(), during = async (names, wrote, how) => { w.kept.forget('likes'); const p = w.made(how); await new Promise(r => setImmediate(r)); w.kept.touched(names, wrote); await p; const n = w.asked; await w.made(how); return w.asked - n; };
  assert.deepStrictEqual([await during([999], [998], { of: [42] }), await during([700], [], { of: [42] }), await during([999], [42], { of: [42] }), await during([999], []), await during(null, [], { of: [42] })], [0, 1, 1, 1, 1]);
});
test('after a merge all is read afresh, and what takes long is handed out as it was until it is made anew, which rests as ever', async () => {
  const w = liked(), slow = { behind: true }; w.slow = 300; await w.made(slow, 'heavy'); w.slow = 0; await w.made({ of: [42] }); const n = w.asked; w.n = 2; for (let i = 0; i < 5; i++) { w.kept.forget(); assert.strictEqual(await w.made(slow, 'heavy'), 1); await w.rest(); } assert.strictEqual(w.asked, n, 'it did not rest'); assert.strictEqual(await w.made({ of: [42] }), 2);
  w.t += 6000; await w.made(slow, 'heavy'); await w.rest(); assert.strictEqual(await w.made(slow, 'heavy'), 2);
});
test('whoever comes after something was written waits for what is read after it, and not for what was begun before', async () => {
  const w = liked(), first = w.made(); await new Promise(r => setImmediate(r)); w.n = 2; w.news = [5]; assert.deepStrictEqual(await Promise.all([first, w.made(), w.made()]), [1, 2, 2]); assert.strictEqual(w.asked, 2); assert.strictEqual(await w.made(), 2); assert.strictEqual(w.asked, 2);
});
test('what takes long is handed out as it was while it is made anew, and rests twenty times as long as it took', async () => {
  const w = liked(), how = { behind: true }; w.slow = 300; assert.strictEqual(await w.made(how), 1); w.n = 2; w.news = [9]; assert.strictEqual(await w.made(how), 1); await w.rest(); assert.strictEqual(w.asked, 1, 'it did not rest');
  w.t += 6000; assert.strictEqual(await w.made(how), 1); await w.rest(); assert.strictEqual(await w.made(how), 2); assert.strictEqual(w.asked, 2);
  const outer = () => w.kept.made('of it', async () => '<' + await w.made(how) + '>'); assert.strictEqual(await outer(), '<2>'); w.n = 3; w.news = [9]; w.t += 7000; assert.strictEqual(await outer(), '<2>'); await w.rest(); assert.strictEqual(await outer(), '<3>', 'what is made of it has it made anew, and follows');
});
test('what is made anew behind whoever asked is no doing of theirs: it is run aside, and what they wait for is not', async () => {
  const at = new (require('async_hooks').AsyncLocalStorage)(), by = []; let t = 1e6; const kept = memory({ now: () => t, q: async () => [], aside: work => at.run('behind', work) }), list = () => kept.made('list', async () => { by.push(at.getStore()); return by.length; }, { behind: true });
  await at.run('a page', async () => { assert.strictEqual(await list(), 1); t += 400000; assert.strictEqual(await list(), 1); }); await new Promise(r => setTimeout(r, 5)); assert.deepStrictEqual(by, ['a page', 'behind']); assert.strictEqual(await list(), 2);
});
test('where it says so, what is quickly made follows anything that is written, and only what takes long goes by what it is about, and is handed out as it was', async () => {
  const w = liked(), how = { of: [42], long: true }; assert.strictEqual(await w.made(how), 1); w.n = 2; assert.strictEqual(await w.made(how), 1, 'nothing was written'); w.news = [999]; assert.strictEqual(await w.made(how), 2, 'whatever it was'); w.kept.touched([999]); assert.strictEqual(w.kept.counts().things, 0, 'and nothing is remembered of it');
  w.slow = 900; w.n = 3; assert.deepStrictEqual(await Promise.all([w.made(how), w.made(how)]), [3, 3]); assert.strictEqual(w.asked, 3, 'whoever comes meanwhile waits for the same'); w.n = 4; w.news = [999]; assert.strictEqual(await w.made(how), 3, 'it has nothing to do with that'); assert.strictEqual(w.asked, 3);
  w.t += 20000; w.news = [42]; assert.strictEqual(await w.made(how), 3, 'nobody waits for it again'); await w.rest(); assert.strictEqual(await w.made(how), 4); w.t += 20000; w.slow = 0; w.n = 5; w.news = [42]; await w.made(how); await w.rest(); assert.strictEqual(await w.made(how), 5); w.n = 6; w.news = [999]; assert.strictEqual(await w.made(how), 6, 'one that has become quick is waited for again');
});
test('what the clock changes is made again once it is as old as it says it may be', async () => {
  const w = liked(), how = { of: [5], lasts: 60000 }; await w.made(how); w.n = 2; w.t += 59000; assert.strictEqual(await w.made(how), 1); assert.strictEqual(w.asked, 1); w.t += 2000; assert.strictEqual(await w.made(how), 2, 'whoever asks waits for it');
  const until = { of: [5], lasts: n => n * 1000 }; await w.made(until, 'by what was made'); w.n = 3; w.t += 1999; assert.strictEqual(await w.made(until, 'by what was made'), 2); w.t += 2; assert.strictEqual(await w.made(until, 'by what was made'), 3);
  const slow = { behind: true, lasts: 60000 }; await w.made(slow, 'heavy'); w.n = 4; w.t += 61000; assert.strictEqual(await w.made(slow, 'heavy'), 3); await w.rest(); assert.strictEqual(await w.made(slow, 'heavy'), 4, 'and what takes long is given as it was meanwhile');
});
test('what is made of it is made again with it, and what is not to be kept is never handed out twice', async () => {
  const w = liked(), how = { of: [5], lasts: 60000 }, outer = () => w.kept.made('of it', async () => '<' + await w.made(how) + '>'); assert.strictEqual(await outer(), '<1>'); w.n = 2; w.t += 59000; assert.strictEqual(await outer(), '<1>'); w.t += 2000; assert.strictEqual(await outer(), '<2>'); assert.strictEqual(w.asked, 2);
  const none = { behind: true, lasts: n => (n > 5 ? 60000 : 0) }, over = () => w.kept.made('of what is not there yet', async () => '<' + await w.made(none, 'not yet') + '>'); assert.deepStrictEqual([await w.made(none, 'not yet'), await over()], [2, '<2>']); w.n = 6;
  assert.deepStrictEqual([await over(), await w.made(none, 'not yet')], ['<6>', 6], 'whoever asks waits for it'); const asked = w.asked; await over(); await w.made(none, 'not yet'); assert.strictEqual(w.asked, asked, 'and then it is kept');
});
test('a view is told to what counts the views of whoever looked, and to nothing else', async () => {
  const w = liked(), mine = { of: [42], seen: [7] }; await w.made(mine); await w.made({ of: [42] }, 'other'); w.n = 2; w.kept.saw([8]); assert.strictEqual(await w.made(mine), 1); w.kept.saw([7, 9]); assert.strictEqual(await w.made(mine), 2); assert.strictEqual(await w.made({ of: [42] }, 'other'), 1);
});
test('a list that says every number it follows is dropped by what names one of these, and by nothing its questions asked for, were answered with, or somebody wrote', async () => {
  const w = liked(), how = { names: v => [42, v * 1000] }, list = () => w.made(how, 'list'); await list(); w.n = 2; w.kept.touched([5, 700, 999, 2000], [42, 1000]); assert.strictEqual(await list(), 1); assert.strictEqual(w.asked, 1);
  w.kept.touched([999, 42]); assert.strictEqual(await list(), 2); w.n = 3; w.kept.touched([1000]); assert.strictEqual(await list(), 2, 'what it was made of before'); w.kept.touched([2000]); assert.strictEqual(await list(), 3, 'what it says since'); w.kept.touched(null); w.n = 4; assert.strictEqual(await list(), 4, 'more than can be told');
  const during = async names => { w.kept.forget('list'); const p = list(); await new Promise(r => setImmediate(r)); w.kept.touched(names); await p; const n = w.asked; await list(); return w.asked - n; }; assert.deepStrictEqual([await during([5, 999]), await during([42])], [0, 1], 'what is written while it is made');
});
test('and whose name and picture it shows drops it once that is written anew, and not where a link names it', async () => {
  const w = liked(), how = { names: () => [42], shows: v => [7, v + 7000] }, list = () => w.made(how, 'list'); await list(); w.n = 2; w.kept.changed([[7, 8], [8, 7], [9, null, '@nine']]); w.kept.touched([7, 8, 9]); assert.strictEqual(await list(), 1);
  w.kept.changed([[7, null, '@seven']]); assert.strictEqual(await list(), 2); w.n = 3; w.kept.changed([[7001, null, '@before']]); assert.strictEqual(await list(), 2); w.kept.changed([[7002, null, '@since']]); assert.strictEqual(await list(), 3); w.n = 4; w.kept.changed(null); assert.strictEqual(await list(), 4, 'more than can be told');
  w.kept.forget('list'); const p = list(); await new Promise(r => setImmediate(r)); w.n = 5; w.kept.changed([[7, null, '@seven']]); w.kept.touched([7]); await p; assert.strictEqual(await list(), 5, 'written while it was made');
  const eyes = { names: () => [42], seen: v => (v > 5 ? [7] : []) }, views = () => w.made(eyes, 'views'); await views(); w.n = 6; w.kept.saw([7]); assert.strictEqual(await views(), 5, 'no view counts yet'); w.kept.touched([42]); await views(); w.n = 7; w.kept.saw([7]); assert.strictEqual(await views(), 7, 'whose views count is told by what was made');
});
test('what is asked apart is no part of what is made, and is dropped as ever', async () => {
  const w = liked(), part = () => w.made({ of: [42] }, 'part'), list = () => w.kept.made('list', async () => 'n' + await w.kept.apart(part), { names: () => [1] }); assert.strictEqual(await list(), 'n1'); w.n = 2; w.kept.touched([42]); assert.deepStrictEqual([await part(), await list()], [2, 'n1']); w.kept.touched([1]); assert.strictEqual(await list(), 'n2');
  memory.use(null); assert.strictEqual(await memory.apart(async () => 5), 5, 'and where there is no memory it is asked all the same');
});
test('what is made of something made of intents is dropped with it', async () => {
  const w = liked(), outer = () => w.kept.made('outer', async () => 'n' + await w.made({ of: [42] })); assert.strictEqual(await outer(), 'n1'); w.n = 2; w.news = [999]; assert.strictEqual(await outer(), 'n1'); w.news = [42]; assert.strictEqual(await outer(), 'n2'); assert.strictEqual(w.asked, 2);
  w.kept.forget('likes'); w.n = 3; assert.strictEqual(await outer(), 'n3', 'one that is forgotten takes with it what was made of it');
});

// the memory and Mench's pulse as the server ties them (server.js): asked once a second at the most, it tells what was written, which sets off more (`set`)
const tied = () => { const w = { t: 1e6, says: 'x', last: 100, about: null }, p = require('./apps/4341.pulse')({ now: () => w.t, q: async () => { await null; w.last++; return [{ last: String(w.last), moved: String(w.last), names: [1], wrote: [1], about: w.about }]; }, changed: c => { w.kept.changed(c); if (w.set) w.set(); } });
  w.kept = memory({ now: () => w.t, q: async () => { await null; return [{ id: 5, name: w.says }]; }, told: () => p.told() }); w.made = w.kept.made; return w; };
test('what something sets off while it is made is no part of it, once it is made or where what was written set it off: two that are made of one another would be looked through without end', async () => {
  const w = tied(), menu = () => w.made('menu', async () => { setTimeout(() => page().catch(() => {}), 5); return (await w.kept(ONE, [[5]]))[0].name; }), page = () => w.made('page', async () => 'p' + await menu());
  await menu(); await new Promise(r => setTimeout(r, 30)); assert.deepStrictEqual([await page(), await menu()], ['px', 'x']); w.says = 'z'; w.t += 1500; w.kept.changed([[5, null, '@z']]); assert.deepStrictEqual([await page(), await menu()], ['pz', 'z']);
  const v = tied(), list = () => v.made('list', async () => { v.t += 1500; return (await v.kept(ONE, [[5]]))[0].name; }), rules = () => v.made('rules', async () => 'r' + await list()); await list(); v.about = [[7, null, '@other', null, null]]; v.set = () => { v.set = null; rules().catch(() => {}); };
  v.kept.forget('list'); await list(); assert.strictEqual(v.set, null, 'told while the list was made'); await new Promise(r => setTimeout(r, 30)); assert.deepStrictEqual([await rules(), await list()], ['rx', 'x']);
});

test('no two places keep something under one name: the second would be handed what the first made', () => {
  const fs = require('fs'), path = require('path'), at = new Map();
  for (const f of ['.', 'apps'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(x => x.endsWith('.js') && !/\.(test|page|menus|browser)\./.test(x)).map(x => path.join(d, x)))) fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').forEach((l, i) => { for (const m of l.matchAll(/\bmade\('([^']+)',/g)) at.set(m[1], [...(at.get(m[1]) || []), f + ':' + (i + 1)]); });
  assert.ok(at.size > 20); assert.deepStrictEqual([...at].filter(([, all]) => all.length > 1), []);
});

(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('memory: ' + passed + ' tests passed'); })();
