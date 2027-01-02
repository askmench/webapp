// Tests for apps/6287.layer.js: the app in hand follows the work, every append leaves for the database naming it, and an app is
// found by the handle it was born with, the one it has today, or the page a request came from. Run: node apps/6287.layer.test.js
'use strict';
const assert = require('assert');
const L = require('./6287.layer');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const tick = ms => new Promise(done => setTimeout(done, ms));

(async () => {
  await test('an append leaves as append_via with the app first, whatever else it says', () => {
    assert.strictEqual(L.stamp('SELECT mench.append($1, $2, $3, p_replaces => $4)', 77), 'SELECT mench.append_via(77, $1, $2, $3, p_replaces => $4)');
    assert.strictEqual(L.stamp('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5) AS id', '4163371'), 'SELECT mench.append_via(4163371, $1, $2, $3, p_entity_in => $4, p_entity_out => $5) AS id');
    assert.strictEqual(L.stamp('SELECT count(mench.append($1, $2, $3, p_replaces => x.id)) AS n FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x', 5),
      'SELECT count(mench.append_via(5, $1, $2, $3, p_replaces => x.id)) AS n FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x');
    assert.strictEqual(L.stamp('SELECT mench.append ($1, $2, $3)', 9), 'SELECT mench.append_via(9, $1, $2, $3)');
  });
  await test('words that are blanked name the app too, and so does what is written of it', () => {
    const s = 'SELECT count(mench.takedown(x.id, $1, 44395)) FROM (SELECT unnest($2::bigint[]) AS id ORDER BY 1) x', out = 'SELECT count(mench.takedown_via(5, x.id, $1, 44395)) FROM (SELECT unnest($2::bigint[]) AS id ORDER BY 1) x';
    assert.deepStrictEqual([L.stamp(s, 5), L.stamp(out, 9), L.stamp(s, 0), L.stamp(s, 5, '2026-12-31T17:00:00.000Z')], [out, out, s, out]);
  });
  await test('every append of a statement is stamped, and one already stamped is left alone', () => {
    const two = 'WITH a AS (SELECT mench.append($1, $2, $3, p_replaces => $4) AS id) SELECT mench.append($1, $2, $5, p_entity_in => $6, p_entity_out => $7) FROM a';
    const out = L.stamp(two, 12);
    assert.strictEqual(out.split('mench.append_via(12, ').length - 1, 2);
    assert.ok(!/mench\.append\(/.test(out));
    assert.strictEqual(L.stamp(out, 12), out);
    assert.strictEqual(L.stamp(out, 99), out, 'a statement that names its app keeps it');
  });
  await test('nothing else is touched: no app, no append, not a statement', () => {
    const s = 'SELECT mench.append($1, $2, $3)';
    for (const none of [0, null, undefined, '', 'abc', -4, 1.5, NaN, '7; DROP TABLE x']) assert.strictEqual(L.stamp(s, none), s);
    assert.strictEqual(L.stamp('SELECT id FROM mench.interactions WHERE id = $1', 7), 'SELECT id FROM mench.interactions WHERE id = $1');
    assert.strictEqual(L.stamp('SELECT mench.appendix($1)', 7), 'SELECT mench.appendix($1)');
    assert.strictEqual(L.stamp('SELECT other.mench.append_via(1, $1)', 7), 'SELECT other.mench.append_via(1, $1)');
    assert.strictEqual(L.stamp(null, 7), null);
  });

  await test('the app in hand follows the work: across awaits, timers and what is started and not waited for', async () => {
    assert.strictEqual(L.now(), 0);
    const seen = [];
    await L.as(41, async () => {
      seen.push(L.now());
      await tick(2); seen.push(L.now());
      setTimeout(() => seen.push(L.now()), 2);                                // started, not waited for
      (async () => { await tick(4); seen.push(L.now()); })();
      await Promise.all([tick(1).then(() => seen.push(L.now())), tick(1).then(() => seen.push(L.now()))]);
    });
    await tick(12);
    assert.deepStrictEqual(seen, [41, 41, 41, 41, 41, 41]);
    assert.strictEqual(L.now(), 0, 'and it ends with the work');
  });
  await test('two pieces of work at once each keep their own app, and one started inside another is its own', async () => {
    const got = {};
    await Promise.all([L.as(1, async () => { await tick(5); got.a = L.now(); }), L.as(2, async () => { await tick(1); got.b = L.now(); await L.as(3, async () => { await tick(1); got.c = L.now(); }); got.d = L.now(); })]);
    assert.deepStrictEqual(got, { a: 1, b: 2, c: 3, d: 2 });
    await L.as('not a number', async () => assert.strictEqual(L.now(), 0));
  });
  await test('a request enters its app once it is known, and what follows is that app\'s', async () => {
    const one = async app => { await tick(1); L.enter(app); await tick(2); return L.now(); };
    assert.deepStrictEqual(await Promise.all([one(8), one(9), one(0)]), [8, 9, 0]);
  });

  // a pool as pg's: query(text, values) and connect() → a connection with query and release; connect(callback) is its own use
  const fakePool = () => {
    const sent = [], client = { query: async (text, values) => { sent.push(['client', typeof text === 'string' ? text : text.text, values]); return { rows: [] }; }, release() {} };
    const pool = { query: async (text, values) => { sent.push(['pool', typeof text === 'string' ? text : text.text, values]); return { rows: [] }; },
      connect: (cb) => cb ? cb(null, client) : Promise.resolve(client) };
    return { pool, sent, client };
  };
  await test('once it does, what a pool sends and what its connections send name the app in hand', async () => {
   
    const { pool, sent, client } = fakePool(); L.track(pool);
    await pool.query('SELECT mench.append($1, $2, $3)', [1, 2, 3]);                                   // no app in hand
    await L.as(5, async () => {
      await pool.query('SELECT mench.append($1, $2, $3)', [1, 2, 3]);
      await pool.query({ text: 'SELECT mench.append($1, $2, $3, p_replaces => $4)', values: [1, 2, 3, 4] });
      const c = await pool.connect();
      await c.query('BEGIN'); await c.query('SELECT mench.append($1, $2, $3, p_value => $4) AS id', [1, 2, 3, 'x']); await c.query('COMMIT'); c.release();
      const again = await pool.connect(); assert.strictEqual(again, c);
      await again.query('SELECT mench.append($1, $2, $3)');
      await pool.query('SELECT 1');
    });
    await L.as(6, async () => { const c = await pool.connect(); await c.query('SELECT mench.append($1, $2, $3)'); });      // the same connection, another app
    pool.connect((err, c) => { assert.strictEqual(c, client); });                                      // the pool's own use still gets its connection
    assert.deepStrictEqual(sent.map(x => x[1]), ['SELECT mench.append($1, $2, $3)', 'SELECT mench.append_via(5, $1, $2, $3)', 'SELECT mench.append_via(5, $1, $2, $3, p_replaces => $4)',
      'BEGIN', 'SELECT mench.append_via(5, $1, $2, $3, p_value => $4) AS id', 'COMMIT', 'SELECT mench.append_via(5, $1, $2, $3)', 'SELECT 1', 'SELECT mench.append_via(6, $1, $2, $3)']);
    assert.deepStrictEqual(sent[4][2], [1, 2, 3, 'x'], 'what a statement is sent with is not touched');

  });

  await test('what was done at a moment that has passed carries it, with its app or without, until that work has ended', async () => {
    const { pool, sent } = fakePool(), at = '2026-12-31T17:00:00.000Z', left = []; L.track(pool);
    let ended = () => {}; const over = new Promise(r => { ended = r; });      // (what it leaves running goes on once it has ended, and not after some milliseconds: a busy machine is late)
    await L.when(at, 5, async () => { await pool.query('SELECT mench.append($1, $2, $3)'); assert.deepStrictEqual([L.now(), L.moment()], [5, at]); over.then(() => left.push(L.moment())); await tick(1); }); ended();
    await L.when(new Date(at), 0, () => pool.query('SELECT mench.append($1, $2, $3)')); await assert.rejects(L.when('not a time', 5, async () => {}), RangeError); await tick(6);
    assert.deepStrictEqual(sent.map(x => x[1]), ["SELECT mench.append_at('2026-12-31T17:00:00.000Z', 5, $1, $2, $3)", "SELECT mench.append_at('2026-12-31T17:00:00.000Z', NULL, $1, $2, $3)"]); assert.ok(left[0] > at && L.moment() > at, 'what it leaves running is of now');
  });

  await test('a request of an app that acts for its member is all its doing, whichever window it goes through, until it is answered', async () => {
    const { pool, sent } = fakePool(), later = []; L.track(pool); let done = () => {};
    await (async () => {
      await tick(1); done = L.enter(70, true); assert.deepStrictEqual([L.now(), L.acting()], [70, true]);
      await L.as(5, async () => { assert.strictEqual(L.now(), 70, 'the window an intent is written in'); await pool.query('SELECT mench.append(1, 2, 3)'); await L.as(6, () => pool.query('SELECT mench.append(1, 2, 3)')); });
      await L.as(9, async () => { assert.deepStrictEqual([L.now(), L.acting()], [9, false], 'a run of a loop'); await L.as(5, async () => assert.strictEqual(L.now(), 5)); }, true);
      await L.as(null, async () => assert.strictEqual(L.now(), 0));
      L.as(5, () => setTimeout(() => later.push(L.now()), 6)); setTimeout(() => later.push(L.now()), 6);
    })();
    done(); await tick(12); assert.deepStrictEqual(later, [5, 70], 'what it leaves running is of the app it belongs to');
    assert.deepStrictEqual(sent.map(x => x[1]), ['SELECT mench.append_via(70, 1, 2, 3)', 'SELECT mench.append_via(70, 1, 2, 3)']);
    await (async () => { await tick(1); L.enter(70); await L.as(5, async () => assert.deepStrictEqual([L.now(), L.acting()], [5, false], 'any other app is the page in front and nothing more')); })();
  });

  // Mench's apps: @apps (10) lists Home, Listings, the app born ListingChannels and called Channels today, and the one born Channels and called Ratings
  const rows = [{ id: 10, handle: 'apps', name: 'Apps', born: 'apps' }, { id: 11, handle: 'Home', name: 'Home', born: 'home' }, { id: 12, handle: 'Listings', name: 'Listings', born: 'listings' },
    { id: 13, handle: 'Channels', name: 'Channels', born: 'listingchannels' }, { id: 14, handle: 'Ratings', name: 'Ratings', born: 'channels' }, { id: 15, handle: 'Post', name: 'Post', born: 'intent' }, { id: 16, handle: 'Profile', name: 'Profile', born: 'profile' }];
  const dir = L.directory({ q: async () => rows, home: 10, include: 4230 });
  await test('an app is found by the handle it was born with, the one it has today, or its id; anything else is no app', async () => {
    assert.strictEqual(await dir.find('Listings'), 12);
    assert.strictEqual(await dir.find('@listings'), 12);
    assert.strictEqual(await dir.find('apps'), 10);
    assert.strictEqual(await dir.find('Channels'), 14, 'the code names an app by its birth: born Channels is Ratings today');
    assert.strictEqual(await dir.find('ListingChannels'), 13);
    assert.strictEqual(await dir.find('Ratings'), 14);
    assert.strictEqual(await dir.find('channels', true), 13, 'an address names it by the handle it has today');
    assert.strictEqual(await dir.find('14'), 14);
    for (const no of ['', null, undefined, 'Shervin', '999', '12; x', 'listings/1']) assert.strictEqual(await dir.find(no), 0);
  });
  await test('which of them act for a member is a list on Mench', async () => {
    assert.strictEqual(await dir.acts(14), false, 'before Mench holds that list none does');
    const q = async (sql, args) => (/ AS live\b/.test(sql) ? [{ born: 'appsthatactforamember', id: 30, live: true }] : /l\.entity_out AS id/.test(sql) ? (args.includes(30) ? [{ id: 14, value: 'Claude' }] : []) : rows), these = L.directory({ q, home: 10, include: 4230 });
    assert.deepStrictEqual(await Promise.all([14, '14', 12, 0, null].map(these.acts)), [true, true, false, false, false]);
    const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0 Safari/537.36'; assert.deepStrictEqual(await Promise.all([MAC.replace('Chrome', 'Claude/20.1 Chrome'), 'Claude/20.1', MAC, 'NotClaude/2', 'Claude', '', undefined].map(these.looks)), [true, true, false, false, false, false, false], 'and how the browser it looks at pages with calls itself'); assert.strictEqual(await dir.looks('Claude/20.1'), false);
  });
  await test('the app of a request: what its page says, or else the page it came from', async () => {
    const req = (app, referer) => ({ headers: { ...(app === undefined ? {} : { 'x-mench-app': app }), ...(referer ? { referer } : {}) } });
    assert.strictEqual(await dir.ofRequest(req('Listings', 'https://mench.com/')), 12);
    assert.strictEqual(await dir.ofRequest(req('Channels', 'https://mench.com/listings')), 14);
    assert.strictEqual(await dir.ofRequest(req(undefined, 'https://mench.com/listings?genie=on')), 12);
    assert.strictEqual(await dir.ofRequest(req(undefined, 'https://mench.com/channels/abc')), 13);
    assert.strictEqual(await dir.ofRequest(req('NoSuchApp', 'https://mench.com/')), 11, 'a name that is no app falls back to the page');
    assert.strictEqual(await dir.ofRequest(req(undefined, 'https://mench.com/')), 11);
    assert.strictEqual(await dir.ofRequest(req(undefined, 'https://mench.com/@Shervin?tab=intents')), 16);
    assert.strictEqual(await dir.ofRequest(req(undefined, 'https://mench.com/SomeHashtag')), 15);
    assert.strictEqual(await dir.ofRequest(req(undefined, 'not an address %')), 0);
    assert.strictEqual(await dir.ofRequest(req(undefined, undefined)), 0);
    assert.strictEqual(await dir.ofRequest(req('', undefined)), 0);
  });
  await test('work run as no app, inside an app\'s work, leaves its statements as written (the migration defines mench.append itself)', async () => {
    const sent = [], pool = { query: async t => { sent.push(typeof t === 'string' ? t : t.text); return { rows: [] }; }, connect: async () => ({ query: async t => { sent.push(t); return { rows: [] }; }, release() {} }) };
    L.track(pool);
    const define = 'CREATE OR REPLACE FUNCTION mench.append(p_domain bigint) RETURNS bigint';
    await L.as(77, async () => {
      await L.as(null, async () => { await pool.query(define); const c = await pool.connect(); await c.query(define); assert.strictEqual(L.now(), 0); });
      assert.strictEqual(L.now(), 77, 'and the app in hand is back once that work is done');
      await pool.query('SELECT mench.append(1, 2, 3)');
    });
    assert.deepStrictEqual(sent, [define, define, 'SELECT mench.append_via(77, 1, 2, 3)']);
  });
  await test('what no app started is the server\'s own doing: a timer, its start, a request that names none', async () => {
    const sent = [], pool = { query: async t => { sent.push(t); return { rows: [] }; }, connect: async () => null }; L.track(pool); L.stands(90);
    try {
      await pool.query('SELECT mench.append(1, 2, 3)'); await L.as(7, () => pool.query('SELECT mench.append(1, 2, 3)')); await L.as(0, () => pool.query('SELECT mench.append(1, 2, 3)')); await L.as(null, () => pool.query('SELECT mench.append(1, 2, 3)'));
      assert.strictEqual(await (async () => { await tick(1); L.enter(0); return L.now(); })(), 90);
    } finally { L.stands(0); }
    assert.deepStrictEqual(sent.map(t => (/_via\((\d+)/.exec(t) || [])[1]), ['90', '7', '90', undefined]);
  });
  await test('every statement that writes is told, through the pool or a connection taken from it; a reading is not', async () => {
    let told = 0; const pool = { query: async () => ({ rows: [] }), connect: async () => ({ query: async () => ({ rows: [] }), release() {} }) };
    L.track(pool, { wrote: () => told++ }); await pool.query('SELECT 1'); await pool.query({ text: '  WITH x AS (SELECT 1) SELECT 1' }); assert.strictEqual(told, 0);
    await pool.query('SELECT mench.append(1, 2, 3)'); const c = await pool.connect(); await c.query('BEGIN'); await c.query('SELECT 1'); await c.query('COMMIT'); assert.strictEqual(told, 3);
  });

  console.log(process.exitCode ? 'applayer: some tests FAILED' : 'applayer: ' + passed + ' tests passed');
})();
