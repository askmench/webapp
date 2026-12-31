// What a loop says on its lines (apps/3904406.lines.js): when, only if, do, ask first. What Mench is, in full: https://mench.com/about
// Run: node apps/3904406.lines.test.js. Where MENCH_TEST_PG names a scratch database, which is emptied, one that asks first is followed on a Mench of its own.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./3904406.lines'), mench = require('../interactions'), { ENTITY, INTENT, MENTION, INCLUDE, MENTIONS } = require('../ids'), N = Number;
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

// Mench as these tests need it: the works under Do with what stands under each, and the lines of one loop
const WORKS = { CheckoutCleaningSync: { measures: { goeson: 'SameGuestGoesOn', nights: 'NightsAGuestStays' }, yes: ['goeson'], numbers: { days: 'DaysAheadForCleanings' } }, LiveRatings: {} };
const IDS = { waitforayes: 1, checkoutcleaningsync: 2, liveratings: 3, sameguestgoeson: 4, nightsagueststays: 5, daysaheadforcleanings: 6 }, NAMES = { SameGuestGoesOn: 'GuestStaysOn' };      // one of them goes by another name since
const at = h => { const id = IDS[h.toLowerCase()], now = NAMES[h] || h; return id ? { id, handle: now, name: now, cover: '', about: '' } : null; };
const loop = (lines, on = ['checkoutcleaningsync', 'liveratings'], at$ = at) => make({ works: WORKS, q: async () => lines.map(([h, value], i) => ({ id: i, entity_type: MENTION, entity_in: IDS[h.toLowerCase()] || 99, value })),
  made: async () => ({ at: at$, on: on && new Map(on.map(born => [born, { kids: born === 'checkoutcleaningsync' ? [{ id: 4, value: '= 0' }, { id: 5, value: '' }] : [] }])) }) });

(async () => {
  await test('what a loop does is a work that stands under Do and that it names, and what holds where it says nothing stands on the link above the measure', async () => {
    const x = await loop([['Loops', '0 9 * * *'], ['CheckoutCleaningSync']]).read(7);
    assert.deepStrictEqual(x, { asks: false, does: [{ h: 'CheckoutCleaningSync', born: 'checkoutcleaningsync', if: [{ key: 'goeson', op: '=', n: 0, own: false }], by: {}, odd: [] }], refs: [99, 2] });
    assert.deepStrictEqual((await loop([['CheckoutCleaningSync'], ['LiveRatings']], ['liveratings']).read(7)).does.map(d => d.born), ['liveratings'], 'one taken off the list is done by no loop');
    assert.deepStrictEqual((await loop([['LiveRatings']], null).read(7)).does.map(d => d.born), ['liveratings'], 'a Mench that has no such list yet');
  });
  await test('its own line comes before that, and one nobody can read is said', async () => {
    const x = (await loop([['CheckoutCleaningSync'], ['SameGuestGoesOn', '>= 0'], ['NightsAGuestStays', '≥ 2'], ['DaysAheadForCleanings', '21'], ['WaitForAYes']]).read(7));
    assert.deepStrictEqual([x.asks, x.does[0].if, x.does[0].by], [true, [{ key: 'goeson', op: '>=', n: 0, own: true }, { key: 'nights', op: '>=', n: 2, own: true }], { days: 21 }]);
    assert.deepStrictEqual((await loop([['CheckoutCleaningSync'], ['SameGuestGoesOn', 'perhaps'], ['DaysAheadForCleanings', 'a few']]).read(7)).does[0].odd, ['@GuestStaysOn perhaps', '@DaysAheadForCleanings a few']);
    assert.deepStrictEqual(await loop([]).one(0, 'CheckoutCleaningSync'), { h: 'CheckoutCleaningSync', born: 'checkoutcleaningsync', if: [{ key: 'goeson', op: '=', n: 0, own: false }], by: {}, odd: [] }, 'where no loop is asked, what holds for everybody');
    assert.deepStrictEqual((await loop([['CheckoutCleaningSync']], undefined, h => (h === 'SameGuestGoesOn' ? null : at(h))).read(7)).does[0].odd, ['@SameGuestGoesOn'], 'a condition Mench does not hold yet: its work is not done');
  });
  await test('a member asks for a line by the name it has today, and only for one the loop can say', async () => {
    const l = loop([['CheckoutCleaningSync']]);
    assert.deepStrictEqual(await l.wanted(7, { GuestStaysOn: '>= 0', nightsagueststays: '', DaysAheadForCleanings: '30', WaitForAYes: true }), { GuestStaysOn: '>= 0', NightsAGuestStays: null, DaysAheadForCleanings: '30', WaitForAYes: '' });
    assert.deepStrictEqual(await l.wanted(7, { WaitForAYes: false }), { WaitForAYes: null });
    for (const no of [{ Loops: '* * * * *' }, { GuestStaysOn: 'perhaps' }, { DaysAheadForCleanings: '@Ann' }, {}, null]) assert.strictEqual(await l.wanted(7, no), null, JSON.stringify(no));
    const s = await l.shown(7); assert.deepStrictEqual([s.asks, s.ask.handle, s.does[0].if.map(m => [m.name, m.yes, m.op, m.n, m.own]), s.does[0].by.map(m => [m.name, m.n, m.own])], [false, 'WaitForAYes', [['GuestStaysOn', true, '=', 0, false], ['NightsAGuestStays', undefined, '', null, false]], [['DaysAheadForCleanings', 14, false]]]);
  });
  await test('the words of the loop are what changes: a line where it stands, a new one last, one that goes, and nothing else', () => {
    const text = 'Keep the cleanings in step\n\nAnd tell them why, @Ann.\n@Loops 0 9 * * *\n@CheckoutCleaningSync\n @days 3\n@Days 4\n@DaysAhead 5\n\n';
    assert.strictEqual(make.changed(text, { Days: '21', WaitForAYes: '' }), 'Keep the cleanings in step\n\nAnd tell them why, @Ann.\n@Loops 0 9 * * *\n@CheckoutCleaningSync\n@Days 21\n@DaysAhead 5\n@WaitForAYes');
    assert.strictEqual(make.changed(text, { Days: null, Nobody: null }), 'Keep the cleanings in step\n\nAnd tell them why, @Ann.\n@Loops 0 9 * * *\n@CheckoutCleaningSync\n@DaysAhead 5');
  });
  await test('every work the code can do is named under Do, since one that does not stand there is done by no loop', () => {
    const src = fs.readFileSync(path.join(__dirname, '3904406.run.js'), 'utf8'), from = src.indexOf('  const WORKS = ['), works = [...src.slice(from, src.indexOf('\n  ];\n', from)).matchAll(/^    \['(\w+)',/gm)].map(m => m[1]), { _, ...held } = require('./3904406.menus').LoopLinesDo; assert.ok(works.length > 10);
    assert.deepStrictEqual(Object.values(held).sort(), ['CheckoutCleaningSync', 'NewModels', ...works].sort(), 'lay a new one under @LoopLinesDo (tray.js), and name it in apps/3904406.menus.js');
    assert.ok(Object.entries(held).every(([k, h]) => k === h.toLowerCase()));
  });

  const url = process.env.MENCH_TEST_PG;
  if (url) {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, at$ = {}, born = require('../born'), pub = require('../publish'), had = [pub.publish, console.log];
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const write = (by, type, c) => mench.write(q, 1, by, type, c), entity = async (h, under, num, value) => { at$[h] = at$[h] || N(await write(12274, ENTITY, { value: '@' + h + '\n\n' + h })); if (under) await write(12274, INCLUDE, { entity_in: at$[under], entity_out: at$[h], num, value }); };
    await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.interactions_id_seq', 50000)`); await q(`SELECT mench.append(1, 12274, $1, p_id => $2, p_value => E'@Mention\\n\\nMention')`, [ENTITY, MENTION]); await write(12274, INCLUDE, { entity_in: MENTIONS, entity_out: MENTION });
    for (const h of ['Loops', 'LoopRun', 'LoopPaused', 'LoopViewsFound', 'LoopViewsTrouble', 'LoopViewsWaits', 'LoopViewsUnderWay', 'LoopViewsCutOff', 'WaitForAYes', 'DaysAheadForCleanings', 'LoopLinesDo', 'Ada']) await entity(h);
    await entity('CheckoutCleaningSync', 'LoopLinesDo', 1); await entity('SameGuestGoesOn', 'CheckoutCleaningSync', 2, '= 0'); await entity('NightsAGuestStays', 'CheckoutCleaningSync', 3);
    const id = N(await write(at$.Ada, INTENT, { value: '#KeepThem\nKeep the cleanings in step' })), line = (h, value) => write(at$.Ada, MENTION, { intent_in: id, entity_in: at$[h], value }); await line('Loops', '0 9 * * *'); await line('CheckoutCleaningSync'); await line('WaitForAYes');
    const did = [], told = [], me = { id: at$.Ada, handle: 'Ada' }, HOME = { id: 1 }; let left = 1, text = 'Keep the cleanings in step\n@Loops 0 9 * * *\n@CheckoutCleaningSync\n@WaitForAYes';
    const run = require('./3904406.run')({ q, pool, made: async (name, build) => build(), HOME, beat: {}, quiet: String, can: async () => true, claims: { has: () => false, take: async () => true, free: async () => {} }, stopping: {}, state: {}, mayIntent: () => true, isFresh: async () => false, asApp: (h, f) => f(), inNameOf: (who, site, f) => f(HOME, me), tell: async (who, what) => { told.push(what.body); },
      checkout: { SAYS: WORKS.CheckoutCleaningSync, sync: async (site, who, o) => { did.push(o.dry ? 'looked' : 'did'); const n = left; if (!o.dry) left = 0; return { n, notes: [] }; }, did: r => (r.n ? 'cleanings: ' + r.n + ' created' : ''), said: r => r.n + ' created', toldOf: () => 'told' },
      asks: { put: async () => null, asked: async () => [] }, pms: { loop: async () => [] }, ai: { paidFor: async () => 0, paidForEach: async () => new Map(), apps: async () => [], modelsAmong: async () => [], modelsUnder: async () => [], agents: { usable: async () => [] }, wake: async () => [], harnessOf: async () => ({}), notebooks: { loopBooks: async () => new Map() } }, named: s => s, lookup: async () => ({}), bodyFor: async p => p.body, bodiesFor: async rows => new Map(rows.map(r => [String(r.id), r.body])), core: () => '', holds: async () => false, source: async () => ({ id, text }) });
    pub.publish = async (p, q$, o) => { text = o.text; }; console.log = () => {};
    const soon = Math.floor(Date.now() / 60000), [loop$] = (await run.loopLinks()), views = async () => (await run.loopViewsOf(me, 'KeepThem')).views.map(v => [v.state, v.said, v.by.handle]);
    try {
      await test('at its times one that asks first only looks: what it would do waits for a yes, and its writer is told of it once', async () => {
        await run.loopRun(loop$, 100); assert.deepStrictEqual([did.splice(0), await views()], [['looked'], [['waits', 'would do: cleanings: 1 created', 'Loops']]]);
        await run.loopRun(loop$, 200); assert.deepStrictEqual([did.splice(0), await views(), told], [['looked'], [['waits', 'would do: cleanings: 1 created', 'Loops']], ['#KeepThem: would do: cleanings: 1 created']], 'the next look takes the place of the one before');
        assert.deepStrictEqual((await run.loopsWork(me)).map(w => w.state), ['waits']);
      });
      await test('its writer\'s yes is a run by hand, whose view stands where the look did; and not this time lets go of it', async () => {
        assert.deepStrictEqual(await run.loopNow(me, { hashtag: 'KeepThem' }), { ok: true, asked: [], said: '1 created', state: 'found' }); assert.deepStrictEqual([did.splice(0), await views()], [['did'], [['found', '1 created', 'Ada']]]);
        await run.loopRun(loop$, soon + 60); assert.deepStrictEqual([did.splice(0), (await views())[0]], [['looked'], ['none', '', 'Loops']], 'nothing left to do: nothing to say yes to');
        left = 2; await run.loopRun(loop$, soon + 120); assert.strictEqual((await views())[0][1], 'would do: cleanings: 2 created'); assert.deepStrictEqual(await run.loopNow(me, { hashtag: 'KeepThem', leave: true }), { ok: true, asked: [], said: '', state: 'none' });
        assert.deepStrictEqual([did.splice(0), left, (await views())[0]], [['looked'], 2, ['none', '', 'Ada']]);
      });
      await test('what its writer changes on its page is written in the words of the intent', async () => {
        assert.strictEqual((await run.loopSays(HOME, me, { hashtag: '#keepthem', set: { SameGuestGoesOn: '>= 0', WaitForAYes: false } })).ok, true); assert.strictEqual(text, 'Keep the cleanings in step\n@Loops 0 9 * * *\n@CheckoutCleaningSync\n@SameGuestGoesOn >= 0');
        await assert.rejects(run.loopSays(HOME, me, { hashtag: 'KeepThem', set: { Loops: '* * * * *' } }), /nothing this loop can say/); await assert.rejects(run.loopSays(HOME, me, { hashtag: 'Another', set: {} }), /not found among yours/);
        assert.deepStrictEqual((await run.saysOf(me, 'CheckoutCleaningSync')).if, [{ key: 'goeson', op: '=', n: 0, own: false }]);
      });
    } finally { [pub.publish, console.log] = had; await pool.end(); }
  }
  console.log(process.exitCode ? 'the lines of a loop: some tests failed' : 'the lines of a loop: ' + passed + ' tests passed' + (url ? '' : ' (set MENCH_TEST_PG to follow one that asks first on a Mench of its own)'));
})();
