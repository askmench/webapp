// Link Map (apps/11716750.js, apps/11716750.page.js): how many of each list stand around the middle, what each says, and where they stand; and with a scratch PostgreSQL database named in MENCH_TEST_PG which of them are tied. Run: node apps/11716750.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), mapOf = require('./11716750'), { shares, placeOf } = mapOf.pure, mench = require('../interactions'), ID = require('../ids'), N = Number, is = assert.deepStrictEqual;
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('a long list leaves room for a short one', () => {
  const rows = k => ({ rows: Array.from({ length: k }, (_, i) => i) }), far = (lists, most) => shares(lists, most).map(l => l.length);
  is(far([rows(50), rows(3), rows(50)], 24), [11, 3, 10]); is(far([rows(2), rows(1)], 24), [2, 1]); is(far([], 24), []); is(far([rows(9)], 4), [4]); is(shares([rows(3)], 2), [[0, 1]], 'the first of each list, in its order');
});
test('each says why it stands there: what its link says, or else what kind of link it is', () => {
  is([', @8516945, @866', '; and so on', null].map(value => placeOf({ handle: 'Cities', value }).why), ['', '', ''], 'the rest of a line that names several is no reason'); is(placeOf({ handle: 'Cities', name: 'Cities', cover: 'far fa-city', value: 'the 8th', type: { name: 'Include' } }), { key: '@cities', handle: 'Cities', name: 'Cities', cover: 'far fa-city', why: 'the 8th', type: 'Include', time: undefined });
  const p = placeOf({ hashtag: 'LateCheckOut', title: 'Late check-out', author: { handle: 'Ann', cover: '' }, said: 'from 11 am', via: { name: 'Mention' } }); is([p.key, p.tag, p.name, p.by, p.why, p.type], ['#latecheckout', 'LateCheckOut', 'Late check-out', 'Ann', 'from 11 am', 'Mention']);
  const shut = placeOf({ hashtag: 'Hidden', title: '', locked: true, type: { name: 'Next' } }); is([shut.name, shut.locked, shut.why], ['', true, '']);
});
test('no two that stand around it lie on one another, on a wide screen and on a phone', () => {
  const src = fs.readFileSync(path.join(__dirname, '11716750.page.js'), 'utf8'), cut = src.slice(src.indexOf('  function lkmRing('), src.indexOf('  const lkmPic = ')), { lkmPlaces, lkmFit } = new Function(cut + '; return { lkmPlaces, lkmFit };')();
  for (const [w, h, a, b, most] of [[1100, 660, 124, 84, 28], [760, 480, 124, 84, 20], [360, 470, 84, 74, 12]]) for (let k = 1; k <= most; k++) {
    const at = lkmPlaces(k, w, h, a, b).map(([x, y]) => [x * w / 100, y * h / 100]); is(at.length, k);
    for (const [x, y] of at) assert.ok(x > a / 2 - 1 && x < w - a / 2 + 1 && y > b / 2 - 1 && y < h - b / 2 + 1, k + ' of ' + w + ': one lies outside');
    const over = at.flatMap((p, i) => at.slice(i + 1).filter(q => Math.abs(p[0] - q[0]) < a * 0.62 && Math.abs(p[1] - q[1]) < b * 0.62)); is(over.length, 0, k + ' of ' + w + ': ' + over.length + ' lie on another');
  }
  // as many are shown as there is room for, whatever the width: each name whole beside the next
  for (let w = 300; w <= 1600; w += 20) { const small = w < 620, h = small ? 470 : Math.min(660, Math.max(480, w * 0.62)), [a, b] = small ? [84, 74] : [124, 84], k = lkmFit(24, w, h, a, b), at = lkmPlaces(k, w, h, a, b); assert.ok(k >= (small ? 7 : w < 800 ? 12 : 18), w + ': only ' + k);
    for (const [i, p] of at.entries()) for (const q of at.slice(i + 1)) assert.ok(Math.abs(p[0] - q[0]) * w / 100 > a - 17 || Math.abs(p[1] - q[1]) * h / 100 > b - 5, w + ': a name lies on another'); }
});

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, E = {};
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); require('../memory').forget(); require('../born').forget();
    for (const h of ['Vancouver', 'Cities', 'Canada', 'Ann']) E[h] = N((await q(`SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h]))[0].id);
    const intent = async (tag, words) => N(await mench.write(q, 12274, E.Ann, ID.INTENT, { value: '#' + tag + '\n' + words })), law = await intent('TheLaw', 'The law'), rule = await intent('OneRule', 'One rule'), shut = await intent('Shut', 'Not for you');
    await mench.write(q, 12274, E.Ann, ID.NEXT, { intent_in: law, intent_out: rule }); for (const i of [law, rule, shut]) await mench.write(q, 12274, E.Ann, ID.MENTION, { entity_in: E.Vancouver, intent_in: i }); await mench.write(q, 12274, E.Ann, ID.MENTION, { entity_in: E.Canada, intent_in: rule }); await mench.write(q, 12274, E.Ann, ID.MENTION, { entity_in: E.Canada, intent_in: shut });
    const tabs = [{ id: 1, key: 'Followings', name: 'Followings', count: 2 }, { id: 2, key: 'Mentions', name: 'Mentions', count: 3 }, { id: 3, key: 'Context', name: 'Context', count: null }, { id: 4, key: 'Followers', name: 'Followers', count: 0 }], asked = [];
    const rows = { Followings: [{ handle: 'Cities', name: 'Cities', value: 'the 8th' }, { handle: 'Canada', name: 'Canada', value: 'since @' + E.Ann + ' and @cities said so' }], Mentions: [{ hashtag: 'TheLaw', title: 'The law' }, { hashtag: 'OneRule', title: 'One rule' }, { hashtag: 'Shut', title: '', locked: true }] };
    const entity = async (site, name, me, tab, a, b, how) => { asked.push([name, tab, !!how]); if (name === 'Old') return { moved: 'Vancouver' }; if (name !== 'Vancouver') return null; return tab === 'COUNTS' ? { tabs } : { shape: 'x', intents: tab === 'Mentions' ? rows.Mentions : [], rows: tab === 'Followings' ? rows.Followings : [] }; };
    const map = mapOf({ q, counts: 'COUNTS', inside: 'INSIDE', read: { entity, intent: async (site, name, me, tab) => (name !== 'TheLaw' ? { locked: true, hashtag: name } : tab === 'COUNTS' ? { tabs: [{ id: 5, key: 'NextIntents', name: 'Next', count: 1 }] } : tab === 'INSIDE' ? { card: { hashtag: 'TheLaw', title: 'The law' } } : { hashtag: 'TheLaw', list: { intents: [], rows: [{ hashtag: 'OneRule', title: 'One rule', type: { name: 'Next' } }] } }) }, tied: async ids => [[E.Canada, E.Cities]].filter(p => p.every(x => ids.includes(x))), listed: async () => [{ id: 2 }, { id: 1 }, { id: 4 }, { id: 5 }] });
    const r = await map.around({}, null, '@Vancouver'); is(r.entity, { handle: 'Vancouver', name: 'Vancouver', cover: '', about: '' }); is(r.lists.map(l => [l.key, l.count, l.places.map(p => p.key)]), [['Mentions', 3, ['#thelaw', '#onerule', '#shut']], ['Followings', 2, ['@cities', '@canada']]], 'in the order Mench gives the lists, and none that is not among them or is empty');
    is(r.lists[1].places.map(p => p.why), ['the 8th', 'since Ann and Cities said so'], 'whom a reason names is said by name'); is(r.ties.map(t => [...t].sort().join(' ')).sort(), ['#onerule #thelaw', '#onerule @canada', '@canada @cities'], 'what an intent says that this reader may not open is not told'); is(asked.filter(a => a[2]).map(a => a[1]), ['Mentions', 'Followings']);
    const one = await map.around({}, null, '@Vancouver', 'followings'); is(one.lists.map(l => [l.key, l.places.length]), [['Mentions', 0], ['Followings', 2]], 'one list by itself, and how long the others are');
    is(await map.around({}, null, '@Old'), { ok: true, moved: '@Vancouver' }); is(await map.around({}, null, '@Nobody'), { ok: true, missing: '@Nobody' }); is(await map.around({}, null, '#Shut'), { ok: true, missing: '#Shut' });
    const i = await map.around({}, null, '#TheLaw'); is([i.intent, i.lists.map(l => l.places.map(p => p.key))], [{ intent: 'TheLaw', title: 'The law' }, [['#onerule']]]); passed++;
  } catch (e) { process.exitCode = 1; console.error('FAILED: what stands around something, on a database\n', e); } finally { await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => console.log('Link Map: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (name a scratch PostgreSQL in MENCH_TEST_PG for the rest)')));
