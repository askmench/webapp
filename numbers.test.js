// The numbers the site decides by (numbers.js): read from the ledger, followed where they change, and never typed where they decide.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const numbers = require('./numbers'), often = require('./often'), held = require('./numbers.test.json');

let passed = 0;
const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n ', e.message); process.exitCode = 1; } };
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { if (/^(node_modules|\.git|extension|web|tools|page)$/.test(f)) continue; const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f) && !/\.test\.js$|\.page\.|\.browser\.js$/.test(f)) files.push(p); } })(__dirname);

// a ledger of a few entities: their births, and the links that place them. `rows` are [the list, the entity, the value], the newest last
const ledger = rows => { const ids = new Map([['numbersthatdecide', 1], ['memberlimits', 2], ['otherlist', 3], ['intentsanhour', 11], ['messagesanhour', 12]]), idOf = h => ids.get(h);
  return async (sql, args) => /split_part\(c\.value/.test(sql) ? args[0].map(h => ({ born: h.slice(1), id: idOf(h.slice(1)), live: true })).filter(r => r.id)
    : /mench\.links/.test(sql) ? rows.now.filter(([l]) => l === 'memberlimits').map(([, h, value]) => ({ id: idOf(h), born: h, value }))
      : /mench\.chains/.test(sql) ? rows.ever.filter(([, h]) => args[0].includes(idOf(h))).map(([, h, value]) => ({ id: idOf(h), value })) : []; };

(async () => {
  await test('a number is read each time it is asked for, in the measure the code counts in', async () => {
    const was = numbers.use({ now: new Map([['intentsanhour', 30], ['minutesananswermaytake', 10], ['percentthatmaybounce', 4]]), lost: [], missing: [] });
    try { const N = numbers({ intents: 'IntentsAnHour', wait: ['MinutesAnAnswerMayTake', 60000], bad: ['PercentThatMayBounce', 0.01] }), may = often(() => N.intents);
      assert.deepStrictEqual({ ...N }, { intents: 30, wait: 600000, bad: 0.04 }); for (let i = 0; i < 30; i++) assert.ok(may(7)); assert.ok(!may(7));
      numbers.use({ now: new Map([['intentsanhour', 31]]), lost: [], missing: [] }); assert.ok(may(7) && !may(7), 'changed on the ledger, it holds at once'); assert.throws(() => N.wait, /holds no number for @MinutesAnAnswerMayTake/); } finally { numbers.use(was); }
  });
  await test('what the ledger says counts, in its own list alone; one taken away goes on as it last was, and is said', async () => {
    numbers({ messages: 'MessagesAnHour' });
    const q = ledger({ now: [['memberlimits', 'intentsanhour', '1,200'], ['otherlist', 'intentsanhour', '5']], ever: [['memberlimits', 'messagesanhour', '250'], ['memberlimits', 'messagesanhour', '300'], ['memberlimits', 'messagesanhour', '3 hundred']] });
    const r = await numbers.ask(q); assert.strictEqual(r.now.get('intentsanhour'), 1200); assert.strictEqual(r.now.get('messagesanhour'), 300); assert.deepStrictEqual(r.lost, ['MessagesAnHour']);
  });
  await test('a number is written as a person writes one', () => {
    for (const [v, n] of [['40', 40], [' 0.5 ', 0.5], ['30,000', 30000], ['1,200.5', 1200.5], ['', null], ['many', null], ['30 a day', null], ['-1', null], ['1,20', null], [null, null]]) assert.strictEqual(numbers.numberOf(v), n, String(v));
  });
  await test('every number the code asks for is one a test knows, and nothing else is', () => {
    const said = new Set(); for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/require\('\.\.?\/numbers'\)\(\{([\s\S]*?)\}\)/g)) for (const h of m[1].matchAll(/'([A-Za-z0-9]+)'/g)) said.add(h[1]);
    assert.ok(said.size > 400); assert.deepStrictEqual([...said].filter(h => typeof held[h] !== 'number'), [], 'add it to numbers.test.json, with what it is'); assert.deepStrictEqual(Object.keys(held).filter(h => !said.has(h)), [], 'nothing asks for it any more');
  });
  await test('no number that decides is typed in the code', () => {
    // how the program goes about its own work, or what a standard fixes: no decision of anybody's
    const WORK = new Set(['memory.js: MOST = 8000', 'pulse.js: MOST = 4000', 'server.js: COUNT_MOST = 4000', 'oauth.js: NAME_MOST = 60', 'oauth.js: URI_MOST = 400', 'oauth.js: STATE_MOST = 2000']);
    const typed = []; for (const f of files) { const s = fs.readFileSync(f, 'utf8'), at = path.relative(__dirname, f); if (at === 'often.js' || at === 'numbers.js') continue;
      for (const m of s.matchAll(/\b(MOST|LIMIT|LIMITS|\w+_MOST) = (?:\{[^}]*?: *\d|\d{2,})|\boften\(\d/g)) if (!WORK.has(at + ': ' + m[0])) typed.push(at + ': ' + m[0].slice(0, 60)); }
    assert.deepStrictEqual(typed, [], 'lay it in tray.js, in a list under @NumbersThatDecide, and read it with numbers.js (AGENTS.md, Adding a number that decides)');
  });
  console.log(process.exitCode ? 'numbers: some tests failed' : 'numbers: ' + passed + ' tests passed');
})();
