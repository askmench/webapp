// The numbers the site decides by (numbers.js): read from Mench, followed where they change, and never typed where they decide.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const numbers = require('./numbers'), often = require('./often'), held = require('./numbers.test.json'), { measures, scripts, read, files: parts } = require('./pageparts');

let passed = 0;
const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n ', e.message); process.exitCode = 1; } };
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { if (/^(node_modules|\.git|extension|web|tools|page)$/.test(f)) continue; const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f) && !/\.test\.js$|\.page\.|\.browser\.js$/.test(f)) files.push(p); } })(__dirname);

// a Mench of a few entities: their births, and the links that place them. `rows` are [the list, the entity, the value], the newest last
const world = rows => { const ids = new Map([['numbersthatdecide', 1], ['memberlimits', 2], ['otherlist', 3], ['intentsanhour', 11], ['messagesanhour', 12]]), idOf = h => ids.get(h);
  return async (sql, args) => /AS born, c\.id/.test(sql) ? args[0].map(h => ({ born: h.slice(1), id: idOf(h.slice(1)), live: true })).filter(r => r.id)
    : /mench\.active_links/.test(sql) ? rows.now.filter(([l]) => l === 'memberlimits').map(([, h, value]) => ({ id: idOf(h), born: h, value }))
      : /mench\.interactions/.test(sql) ? rows.ever.filter(([, h]) => args[0].includes(idOf(h))).map(([, h, value]) => ({ id: idOf(h), value })) : []; };

(async () => {
  await test('a number is read each time it is asked for, in the measure the code counts in', async () => {
    const was = numbers.use({ now: new Map([['intentsanhour', 30], ['minutesananswermaytake', 10], ['percentthatmaybounce', 4]]), lost: [], missing: [] });
    try { const N = numbers({ intents: 'IntentsAnHour', wait: ['MinutesAnAnswerMayTake', 60000], bad: ['PercentThatMayBounce', 0.01] }), may = often(() => N.intents);
      assert.deepStrictEqual({ ...N }, { intents: 30, wait: 600000, bad: 0.04 }); for (let i = 0; i < 30; i++) assert.ok(may(7)); assert.ok(!may(7));
      numbers.use({ now: new Map([['intentsanhour', 31]]), lost: [], missing: [] }); assert.ok(may(7) && !may(7), 'changed on Mench, it holds at once'); assert.throws(() => N.wait, /holds no number for @MinutesAnAnswerMayTake/); } finally { numbers.use(was); }
  });
  await test('what Mench says counts, in its own list alone; one taken away goes on as it last was, and is said', async () => {
    numbers({ messages: 'MessagesAnHour' });
    const q = world({ now: [['memberlimits', 'intentsanhour', '1,200'], ['otherlist', 'intentsanhour', '5']], ever: [['memberlimits', 'messagesanhour', '250'], ['memberlimits', 'messagesanhour', '300'], ['memberlimits', 'messagesanhour', '3 hundred']] });
    const r = await numbers.ask(q); assert.strictEqual(r.now.get('intentsanhour'), 1200); assert.strictEqual(r.now.get('messagesanhour'), 300); assert.deepStrictEqual(r.lost, ['MessagesAnHour']);
  });
  await test('a number is written as a person writes one', () => {
    for (const [v, n] of [['40', 40], [' 0.5 ', 0.5], ['30,000', 30000], ['1,200.5', 1200.5], ['', null], ['many', null], ['30 a day', null], ['-1', null], ['1,20', null], [null, null]]) assert.strictEqual(numbers.numberOf(v), n, String(v));
  });
  await test('several numbers in one value are a list, and a choice stands for the number of its link', async () => {
    const several = numbers({ sizes: 'RatingsAveragedAtATime', twice: ['RatingsAveragedAtATime', 2] }); assert.deepStrictEqual([several.sizes, several.twice], [[10, 100, 1000], [20, 200, 2000]]);
    const delays = numbers.choices('AIResponseDelay'); assert.deepStrictEqual([delays().map(x => x.n), delays.of('Delay10Seconds'), delays.of('Delay15Seconds')], [[0, 5, 10, 30], 10, undefined]);
    const made = { id: 9 }, rows = [['Delay15Seconds', '15'], ['Delay5Seconds', '5'], ['DelayInstant', ''], ['AMinute', 'a minute']];
    const q = async sql => /AS born, c\.id/.test(sql) ? [{ born: '@airesponsedelay'.slice(1), id: made.id, live: true }] : /l\.entity_in = ANY\(\$1::bigint\[\]\) AND l\.entity_type/.test(sql) ? rows.map(([born, value], i) => ({ list: 9, id: 20 + i, born: born.toLowerCase(), value })) : [];
    const r = await numbers.ask(q); assert.deepStrictEqual(r.of.get('airesponsedelay'), [{ id: 20, born: 'delay15seconds', n: 15 }, { id: 21, born: 'delay5seconds', n: 5 }], 'one added there is one more, and one with no number is none');
  });
  await test('a page is told the numbers its own code goes by, each with the code that asks for it', () => {
    const asks = measures().map(h => h.toLowerCase()), all = Object.fromEntries([...asks, 'intentsanhour'].map(h => [h, numbers.of(h)])), { every, own } = require('./pageparts').told({ words: {}, tree: {}, most: all });
    assert.ok(asks.length > 15); assert.strictEqual(own.get('3900252').most.ratingthatisgood, 9, 'what one app alone asks comes with that app');
    assert.deepStrictEqual([...Object.keys(every.most), ...[...own.values()].flatMap(x => Object.keys(x.most || {}))].sort(), [...asks].sort(), 'every one that is asked for, once; and none that is not');
  });
  await test('every number the code asks for is one a test knows, and nothing else is', () => {
    const said = new Set(measures()); for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/require\('\.\.?\/numbers'\)\(\{([\s\S]*?)\}\)/g)) for (const h of m[1].matchAll(/'([A-Za-z0-9]+)'/g)) said.add(h[1]);
    for (const h of require('./apps/7722704.set').asked.N) said.add(h);      // (what Mench for Chrome names, read from its own files)
    const lists = new Set(files.flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/\bchoices\('([A-Za-z0-9]+)'\)/g)].map(m => m[1])).filter(h => h !== 'x')), choice = v => !!v && typeof v === 'object' && !Array.isArray(v);
    assert.ok(said.size > 400); assert.deepStrictEqual([...said].filter(h => typeof held[h] !== 'number' && !Array.isArray(held[h])), [], 'add it to numbers.test.json, with what it is'); assert.deepStrictEqual([...lists].filter(h => !choice(held[h])), [], 'add its choices to numbers.test.json, each with its number');
    assert.deepStrictEqual(Object.keys(held).filter(h => !said.has(h) && !(choice(held[h]) && lists.has(h))), [], 'nothing asks for it any more');
    // a file of names takes the later of two in silence, and a number that two things go by is then another for the first of them
    const own = [...fs.readFileSync(path.join(__dirname, 'numbers.test.json'), 'utf8').replace(/\{[^{}]*\}(?=,)/g, '{}').matchAll(/"([A-Za-z0-9]+)":/g)].map(m => m[1]); assert.deepStrictEqual(own.filter((h, i) => own.indexOf(h) !== i), [], 'there is a number of that name already: give this one a name of its own');
  });
  await test('a page of a phone app, which is loaded once a phone asks for it, is among those that say which numbers they go by', () => {
    for (const load of Object.values(require('./apps/3901682.pages').PARTS)) load();
    const named = fs.readdirSync(path.join(__dirname, 'apps')).filter(f => /\.onphone\.js$/.test(f)).flatMap(f => [...fs.readFileSync(path.join(__dirname, 'apps', f), 'utf8').matchAll(/require\('\.\.\/numbers'\)\(\{([\s\S]*?)\}\)/g)].flatMap(m => [...m[1].matchAll(/'([A-Za-z0-9]+)'/g)].map(x => x[1])));
    assert.ok(named.length > 5); assert.deepStrictEqual(named.filter(h => !numbers.asked.has(h.toLowerCase())), [], 'put its page among PARTS in apps/3901682.pages.js: until then Mench Tests says that nothing goes by them');
  });
  await test('no number that decides is typed in the code', () => {
    // how the program goes about its own work, or what a standard fixes: no decision of anybody's
    const WORK = new Set(['memory.js: MOST = 8000', 'once.js: MOST = 5000', 'apps/4341.pulse.js: MOST = 4000', 'apps/6172865.asked.js: MOST = 400', 'server.js: COUNT_MOST = 4000', 'apps/7694841.oauth.js: NAME_MOST = 60', 'apps/7694841.oauth.js: URI_MOST = 400', 'apps/7694841.oauth.js: STATE_MOST = 2000']);
    // ...and a name that says how much is shown, tried or looked at: what stands here is a step of the work, of which nobody sees more or less
    const STEPS = new Set(['apps/3900164.catalogue.js: TRIES = 9', 'apps/7694826.finds.js: TRIES = 4', 'apps/7748583.js: WIDE = 60', 'apps/44172.js: BACK = 6', 'apps/20307.js: LATE = 300', 'apps/3541686.names.js: LATE = 2500', 'apps/3900164.drop.js: MANY = 400', 'apps/6172865.asked.js: LINES = 2']);
    const typed = []; for (const f of files) { const s = fs.readFileSync(f, 'utf8'), at = path.relative(__dirname, f); if (at === 'often.js' || at === 'numbers.js') continue;
      for (const m of s.matchAll(/\b(SHOWN|SHOWS|ROWS|LINES|MANY|AHEAD|BACK|TRIES|WIDE|LEVELS|ANSWERS|LISTS|NIGHTS|DAYS|LATE|ALIKE) = \d[\d.e]*(?= *[,;])/g)) if (!STEPS.has(at + ': ' + m[0])) typed.push(at + ': ' + m[0]);
      for (const m of s.matchAll(/\b(MOST|LIMIT|LIMITS|\w+_MOST) = (?:\{[^}]*?: *\d|\d{2,})|\boften\(\d/g)) if (!WORK.has(at + ': ' + m[0])) typed.push(at + ': ' + m[0].slice(0, 60)); }
    assert.deepStrictEqual(typed, [], 'lay it in tray.js, in a list under @NumbersThatDecide, and read it with numbers.js (https://mench.com/GiveANumberThatDecidesItsEntity)');
  });
  await test('how long what somebody types may be is said on Mench: a field of a page goes by the number the server goes by', () => {
    // what the database, a standard or another service fixes: a handle or a hashtag (55, with its sign, or an address of it), an email address, a domain, a phone number, a code to sign in with, a text of Twilio's; a name of letters and digits alone; and a field for a few digits
    const FIXED = new Set([55, 60, 61, 62, 254, 253, 6, 1600, 16, 30, 3, 9, 12, 14]), typed = []; let asked = 0;
    for (const f of new Set([...parts(), ...scripts()])) { const s = read(f); asked += (s.match(/ maxlength="' \+ longest\('/g) || []).length; for (const m of s.matchAll(/maxlength="(\d+)"/g)) if (!FIXED.has(Number(m[1]))) typed.push(f + ': ' + m[0]); }
    assert.ok(asked > 90, 'the fields were not found: ' + asked); assert.deepStrictEqual(typed, [], "write maxlength=\"' + longest('CharactersInAName') + '\", with the number the server cuts it at (numbers.js)");
  });
  console.log(process.exitCode ? 'numbers: some tests failed' : 'numbers: ' + passed + ' tests passed');
})();
